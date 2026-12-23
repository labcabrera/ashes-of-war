## ADDED Requirements

### Requirement: Bonuses of a roll are explained
The dialog of the dice SHALL show, for each roll, every value that is added, their total and the result needed on the die. The values MUST be stacked at one
side with what each one means, and told apart by sign and colour. For a hit on a vehicle it SHALL also show the penetration against the armour.

#### Scenario: Shot with modifiers
- **WHEN** a unit shoots with +2 for its weapon and -1 for cover at a target that is hit with 5
- **THEN** the dialog shows both values, a total bonus of +1 and that 4 or more is needed on the die

### Requirement: The way of shooting is chosen with the dice
When a weapon is fired, the dialog SHALL show its profiles with their shots, ballistic, range, penetration, damage and suppression, and the chance of each one against the target. The player SHALL choose
one before rolling. The profiles that cannot be used MUST say why, and the chosen one MUST stay in sight until the end of the attack.

#### Scenario: Machine gun
- **WHEN** a player fires a machine gun and chooses another way of shooting
- **THEN** the number of dice, the modifiers and what is needed change

### Requirement: Players can add modifiers
Before the first roll of an attack, players SHALL be able to add the modifiers of the rulebook that the application does not already apply: aimed, raised position, exposed target and smoke or dust. The
log MUST say which ones have been added.

#### Scenario: Smoke
- **WHEN** a player adds light smoke to a shot
- **THEN** the shot has a -2 that is marked as added, and what is needed on the die changes

#### Scenario: Already applied
- **WHEN** a unit that has aimed shoots
- **THEN** its +2 is already among the modifiers and cannot be added again

### Requirement: The whole attack is seen
While the dice of an attack are rolled, the dialog SHALL keep the previous steps with their dice and what they needed, and name the steps that can come next. At the end it SHALL show what the attack
has done, before the next weapon.

#### Scenario: Damage after a hit
- **WHEN** a shot penetrates
- **THEN** the dialog asks for the damage under the dice of the shot

### Requirement: Dice can be rolled again
Before going on, a player SHALL be able to roll again all the dice of a random roll or only those chosen. When only some are
rolled again, their previous results MUST be shown.

#### Scenario: Some dice
- **WHEN** a player chooses two dice of six and rolls again
- **THEN** only those two change, and each one shows what it had before
