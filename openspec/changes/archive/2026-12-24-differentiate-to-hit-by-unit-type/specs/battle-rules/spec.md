# Spec Delta

## MODIFIED Requirements

### Requirement: Pace affects fire
Moving at tactical or cruise pace SHALL subtract 2 or 4 from the rolls to hit of that turn, and a unit that dashes MUST NOT shoot.
Infantry that dashes loses one point of organisation, and is hit with +4 until its next turn, unless a higher bonus for being in the open applies.

#### Scenario: Tank that advances and fires
- **WHEN** a tank moves at tactical pace and shoots in the same turn
- **THEN** its roll to hit has a -2

### Requirement: Infantry in the open is easy to hit
Infantry without any cover SHALL be hit with +2, or with +5 by the automatic fire of a machine gun. Digging in counts as cover. Only the highest bonus among these and the one for dashing MUST apply.
Automatic fire is that of a light weapon in a profile with negative suppression. Crews of guns and vehicles MUST NOT get these bonuses.

#### Scenario: Machine gun against a squad in the open
- **WHEN** an MG 34/42 shoots with high cadence at a squad in the open at 24 inches
- **THEN** each shot needs 5 or more

#### Scenario: Single shots of a machine gun
- **WHEN** a machine gun shoots with its precision profile at infantry in the open
- **THEN** the bonus is +2

#### Scenario: Submachine guns
- **WHEN** a squad with submachine guns shoots at infantry in the open
- **THEN** the bonus is +2

#### Scenario: Dashing across the open
- **WHEN** infantry that has dashed is in the open
- **THEN** rifles have +4 against it and the automatic fire of machine guns has +5

## ADDED Requirements

### Requirement: Guns are easier to hit than infantry in the same cover
In the same cover, a towed weapon SHALL be easier to hit than infantry. In the open the bonus of machine guns against infantry can be higher than this difference.

#### Scenario: Rifles against a wood
- **WHEN** a rifle shoots without modifiers for distance at a squad and at a PaK 40, both in light cover
- **THEN** it needs an 8 for the squad and a 5 for the gun

#### Scenario: Machine gun against a ruin
- **WHEN** a machine gun shoots with its support profile at a squad and at a PaK 40, both in heavy cover
- **THEN** it needs an 8 for the squad and a 5 for the gun
