## ADDED Requirements

### Requirement: Each weapon is given its target
In the combat phase, choosing a unit that can shoot SHALL open a dialog with its weapons, without blocking the table. The weapons without a target MUST be grey and say so. The player SHALL choose a
weapon and then its target, and shoot at once with every weapon that has one. A target MUST be possible to change or take away before shooting.

#### Scenario: Two weapons at two targets
- **WHEN** a player gives a tank to the gun of a unit and infantry to its machine gun, and shoots
- **THEN** each weapon shoots at its target and neither can shoot again in the turn

#### Scenario: Enemy without a weapon chosen
- **WHEN** a player presses an enemy and no weapon is chosen
- **THEN** the application asks for a weapon, and nothing gets a target

#### Scenario: Weapon that can do nothing
- **WHEN** a player gives a tank as a target to a machine gun
- **THEN** the application says why it cannot shoot at it, and the weapon stays without that target

#### Scenario: The enemy is on watch
- **WHEN** the first shot lets an enemy on watch answer
- **THEN** that is decided first, and the other weapons keep their targets
