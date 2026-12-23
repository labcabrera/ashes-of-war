# Spec Delta

## MODIFIED Requirements

### Requirement: Turns have four phases
Each player SHALL play a whole turn, alternating, with the phases command, movement, actions and combat in that order. The
battle ends after six turns of each player, or when one side has no units left.

#### Scenario: End of a turn
- **WHEN** a player ends their combat phase
- **THEN** the turn of the other player starts with its command phase

#### Scenario: Last turn
- **WHEN** the second player ends the combat phase of their sixth turn
- **THEN** the battle ends and its result is shown

### Requirement: Pace affects fire
Moving at tactical or cruise pace SHALL subtract 2 or 4 from the rolls to hit of that turn, and a unit that dashes MUST NOT shoot.
Infantry that dashes loses one point of organisation, and is hit with +3 until its next turn, unless a higher bonus for being in the open applies.

#### Scenario: Tank that advances and fires
- **WHEN** a tank moves at tactical pace and shoots in the same turn
- **THEN** its roll to hit has a -2

### Requirement: Infantry is worn down before it is destroyed
Each hit on infantry or on the crew of a gun SHALL cause one check: a D6 with the suppression of the weapon against its resilience. Failing costs one
point of organisation, or two with a natural 1. It also causes a casualty with a natural 1 or when 6 points were already lost, which takes one hit point from infantry unless cover saves it. The hit points of infantry are those of its
profile for each base.

#### Scenario: Suppressed without casualties
- **WHEN** a squad with resilience 3+ takes a hit without suppression and rolls a 2
- **THEN** it loses one point of organisation and no hit points

#### Scenario: Natural 1
- **WHEN** a squad in the open with all its organisation rolls a 1 in a check
- **THEN** it loses two points of organisation and one hit point

#### Scenario: Weakened squad
- **WHEN** a squad has half of its hit points or less
- **THEN** half of its individual weapons shoot, rounded up, and its machine guns still shoot

### Requirement: Hitting uses an open roll
A shot SHALL hit when a D6, plus the ballistic value and the modifiers, equals or exceeds the to-hit of the target. Each 6 is rolled again and
added. A 1 MUST never complete a hit, neither in the first die nor after a 6, but a 6 that was already enough still hits. The modifiers are distance, cover, pace, lost organisation (-1 for 1 or 2 points, -2 for 3 or 4, -3 for 5 or 6),
an exposed target, infantry in the open, a raised position (+1) and aiming. Each weapon shoots once in a turn, with one profile.

#### Scenario: Disorganised shooter
- **WHEN** a unit with 3 points of organisation lost shoots
- **THEN** its rolls to hit have a -2

#### Scenario: A 7 is needed
- **WHEN** a shot needs a 7 and its first die is a 6
- **THEN** the next die needs 2 or more, and with a 1 the shot misses

#### Scenario: The 6 was enough
- **WHEN** a shot needs a 5, and rolls a 6 and then a 1
- **THEN** it hits

## ADDED Requirements

### Requirement: Infantry in the open is easy to hit
Infantry without any cover SHALL be hit with +1, or with +4 by the automatic fire of a machine gun. Digging in counts as cover. Only the highest bonus among these and the one for dashing MUST apply.
Automatic fire is that of a light weapon in a profile with negative suppression. Crews of guns and vehicles MUST NOT get these bonuses.

#### Scenario: Machine gun against a squad in the open
- **WHEN** an MG 34/42 shoots with high cadence at a squad in the open at 24 inches
- **THEN** each shot needs 5 or more

#### Scenario: Single shots of a machine gun
- **WHEN** a machine gun shoots with its precision profile at infantry in the open
- **THEN** the bonus is +1

#### Scenario: Submachine guns
- **WHEN** a squad with submachine guns shoots at infantry in the open
- **THEN** the bonus is +1

#### Scenario: Dashing across the open
- **WHEN** infantry that has dashed is in the open
- **THEN** rifles have +3 against it and the automatic fire of machine guns has +4

### Requirement: Cover saves from casualties
Each casualty of infantry or of the crew of a gun in cover SHALL be avoided with a D6: 3 or more in light cover, 2 or more in heavy or fortified cover. High explosive MUST make it 1 point harder.
At 8 inches or less from the shooter there MUST NOT be a save. The organisation lost in the check is lost anyway.

#### Scenario: Saved by a wood
- **WHEN** a squad in light cover rolls a 1 in a check and a 3 in its save, against rifles at 24 inches
- **THEN** it loses two points of organisation and no hit points

#### Scenario: Shell on a ruin
- **WHEN** a high explosive shell causes a casualty to a squad in heavy cover
- **THEN** the squad needs 3 or more to avoid it

#### Scenario: Close fire
- **WHEN** a squad in heavy cover is shot at from 6 inches
- **THEN** its casualties cannot be avoided

### Requirement: Automatic fire reaches into cover
Automatic fire SHALL ignore up to 4 points of the modifier for cover against infantry and crews of guns: all of it in light and heavy cover, and leaving -2 in fortified cover. The save MUST NOT change for it.

#### Scenario: Machine gun against a ruin
- **WHEN** a machine gun shoots with its support profile at a squad in heavy cover
- **THEN** its roll to hit has no modifier for cover, and the squad has its save of 2 or more

#### Scenario: Rifles against the same ruin
- **WHEN** a rifle shoots at that squad
- **THEN** its roll to hit has a -4
