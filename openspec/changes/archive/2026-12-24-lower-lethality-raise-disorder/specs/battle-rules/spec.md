## MODIFIED Requirements

### Requirement: Damage takes hit points from vehicles
A penetration SHALL add a D6, the damage of the weapon and what exceeds the armour. Up to 6 takes 1 hit point and 1 point of organisation; from 7 to 10, a D3 plus 1 hit points and 2 points of organisation;
and more than 10, a D6 plus 3 hit points and 3 points of organisation. No result MUST destroy a vehicle that still has hit points. A destroyed vehicle MUST stay on the table as rough ground with light cover.

#### Scenario: Normal damage
- **WHEN** a penetration adds up to 8
- **THEN** the vehicle loses a D3 plus 1 hit points and two points of organisation

#### Scenario: Superficial damage
- **WHEN** a penetration adds up to 5
- **THEN** the vehicle loses one hit point and one point of organisation, without rolling

#### Scenario: Critical damage
- **WHEN** a penetration adds up to 11 on an intact Tiger I, with 11 hit points, and the die gives a 6
- **THEN** it loses 9 hit points and three points of organisation, and is not destroyed

### Requirement: Infantry is worn down before it is destroyed
Each hit on infantry or on the crew of a gun SHALL cause one check: a D6 with the suppression of the weapon against its resilience. Failing costs one
point of organisation, or three with a natural 1. A natural 1 also causes a casualty when the unit had already lost 3 points or more before that check, counting those of the previous checks of the same shot. No other result MUST cause a casualty. A casualty takes one hit point from infantry, unless cover saves it. The hit points of infantry are those of its
profile for each base.

#### Scenario: Suppressed without casualties
- **WHEN** a squad with resilience 3+ takes a hit without suppression and rolls a 2
- **THEN** it loses one point of organisation and no hit points

#### Scenario: Natural 1
- **WHEN** a squad in the open with all its organisation rolls a 1 in a check
- **THEN** it loses three points of organisation and no hit points

#### Scenario: Natural 1 on a disorganised squad
- **WHEN** a squad in the open with 3 points of organisation lost rolls a 1 in a check
- **THEN** it has 6 points lost and one hit point less

#### Scenario: Two in the same shot
- **WHEN** an untouched squad in the open rolls two natural 1 in the checks of one shot
- **THEN** only the second one causes a casualty

#### Scenario: Nothing left to lose
- **WHEN** a squad with 6 points of organisation lost fails a check with a 2
- **THEN** nothing else happens

#### Scenario: Weakened squad
- **WHEN** a squad has half of its hit points or less
- **THEN** half of its individual weapons shoot, rounded up, and its machine guns still shoot

### Requirement: Organisation is recovered in the command phase
Lost organisation SHALL go from 0 to 6. In its command phase a unit rolls a D6 for every two lost points, rounded up, and recovers a point for each of those that reach its recover value, but MUST NOT go
below its lost hit points in infantry. A unit with 6 points lost MUST NOT shoot or move closer to an enemy in sight.

Infantry and towed weapons in command SHALL add 1 to each of these dice, and a 1 MUST always fail. A unit is in command when another friendly unit with a command keyword is on
the table at its distance or less, between centres, without being shaken nor having lost 6 points. Several commands MUST NOT add up, and the dice of the action Reorganise MUST NOT have this bonus.

#### Scenario: Squad with casualties
- **WHEN** a squad with 3 hit points and 4 points of organisation lost recovers organisation with the best rolls
- **THEN** it still has 3 points lost

#### Scenario: Pinned squad
- **WHEN** a squad has lost 6 points of organisation without casualties
- **THEN** it rolls three dice, and has at least 3 points lost after its command phase

#### Scenario: Squad in command
- **WHEN** a squad that recovers with 3+ is 16 inches from a friendly unit with `hq-3-16` in its command phase
- **THEN** each of its dice recovers a point with 2 or more

#### Scenario: Shaken command
- **WHEN** the only command near a squad fails its morale in the same command phase
- **THEN** the squad recovers without the bonus

#### Scenario: Tank beside a command of infantry
- **WHEN** a tank recovers organisation next to a friendly command unit
- **THEN** it recovers with the value of its profile

### Requirement: Cover saves from casualties
Each casualty of infantry or of the crew of a gun in cover SHALL be avoided with a D6: 3 or more in light cover, 2 or more in heavy or fortified cover. High explosive MUST make it 1 point harder.
At 8 inches or less from the shooter there MUST NOT be a save. The organisation lost in the check is lost anyway.

#### Scenario: Saved by a wood
- **WHEN** a squad in light cover with 3 points of organisation lost rolls a 1 in a check and a 3 in its save, against rifles at 24 inches
- **THEN** it loses three points of organisation and no hit points

#### Scenario: Shell on a ruin
- **WHEN** a high explosive shell causes a casualty to a squad in heavy cover
- **THEN** the squad needs 3 or more to avoid it

#### Scenario: Close fire
- **WHEN** a squad in heavy cover is shot at from 6 inches
- **THEN** its casualties cannot be avoided

### Requirement: Organisation is counted by what is lost
The rulebook and the application SHALL count organisation by the points lost, from 0 to 6, and never by those that are left. The rulebook MUST explain how to do it with counters: one for each point lost and, in infantry, one of another colour for each casualty,
which counts as a point lost and is never recovered. Recovering MUST roll one die for every two points lost, rounded up, casualties included. Counting this way MUST NOT change any result.

#### Scenario: Check failed with a natural 1
- **WHEN** a squad without cover that has lost 3 points fails a check with a 1
- **THEN** it takes two counters of organisation and one of casualty: 6 points lost and one hit point less

#### Scenario: Casualty with 6 points lost
- **WHEN** a squad with 6 points lost, not all of them casualties, has another casualty
- **THEN** a counter of organisation is changed for one of casualty, and it still has 6 points lost

#### Scenario: Dice to recover
- **WHEN** a squad with four counters of organisation and one of casualty recovers
- **THEN** it rolls three dice, and can remove three counters at most
