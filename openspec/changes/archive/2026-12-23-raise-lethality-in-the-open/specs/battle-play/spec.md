# Spec Delta

## ADDED Requirements

### Requirement: Saves are part of the attack
When cover can avoid casualties, the dialog of the dice SHALL ask for all the saves of a shot in one step, after its resilience checks, and say what they need and why. The result of the attack and the log
MUST say how many casualties have been avoided. Without casualties to avoid, the step MUST NOT appear.

#### Scenario: Two casualties in a wood
- **WHEN** a squad in light cover rolls two natural 1 in its checks
- **THEN** the dialog asks for two dice that need 3 or more, and the log says how many casualties were avoided

#### Scenario: Close fire
- **WHEN** the shooter is 8 inches or less from the target
- **THEN** no save is asked for

### Requirement: Bonuses against infantry in the open are explained
Before shooting and in the dialog, the modifier for infantry in the open SHALL appear with its value and its reason, and so SHALL the part of the cover that automatic fire does not ignore.
Players MUST NOT be able to add the modifier of an exposed target to one that already has a bonus for being in the open.

#### Scenario: Choosing between modes
- **WHEN** a player compares the modes of a machine gun against infantry in the open
- **THEN** the automatic ones show +4, the precise one +1, and each one its chance to hit

### Requirement: Battles started with earlier rules go on
A battle saved before a change of the rules SHALL still open with its log, its units and its dice, and go on with the new rules. A battle that is already beyond the last turn MUST end when the player who is
playing ends their turn, and not before.

#### Scenario: Battle in its seventh turn
- **WHEN** a user opens a battle saved in its seventh turn, when battles had eight
- **THEN** it can still be played, a notice says that the rules have changed, and it ends at the end of that turn
