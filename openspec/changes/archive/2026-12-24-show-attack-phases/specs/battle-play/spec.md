## ADDED Requirements

### Requirement: The rolls of an attack are grouped by phase
The dialog of an attack SHALL show its phases in order: to hit, then armour and hit points, or organisation and casualties,
and the result. The current one MUST be marked by more than its colour, and those already done, pending and not needed MUST be
told apart. Each roll MUST be under the name of its phase.

#### Scenario: Shot at a tank
- **WHEN** a player rolls to penetrate
- **THEN** the phase to hit is marked as done, armour as the current one, and hit points as pending

#### Scenario: Every hit is stopped
- **WHEN** no hit goes through the armour
- **THEN** the result shows that the phase of the hit points was not needed

#### Scenario: Other rolls
- **WHEN** the dice are those of morale, recovery or initiative
- **THEN** no phases of an attack are shown

### Requirement: The cover of the target can be chosen
Before the first roll of an attack, players SHALL be able to choose the cover of the target among none, light, heavy and
entrenched. The one measured on the table MUST be chosen at the start and stay marked. The chosen one MUST decide the modifier to hit, the bonus against
infantry in the open and the saves.

#### Scenario: Better cover than on the table
- **WHEN** a squad is in the open on the table and the players choose heavy cover
- **THEN** the shot has -4 instead of the bonus for being in the open, and its casualties are saved with 2 or more

#### Scenario: Several weapons at the same target
- **WHEN** a unit shoots its next weapon at the same target
- **THEN** the cover chosen for the first one is still chosen

#### Scenario: What was chosen is known
- **WHEN** a shot is resolved with another cover than that of the table
- **THEN** the dialog and the log say which one, and that the players chose it

## MODIFIED Requirements

### Requirement: The whole attack is seen
While the dice of an attack are rolled, the dialog SHALL keep the previous steps with their dice and what they needed, and name the phases that can come next. At the end it SHALL show what the attack
has done, before the next weapon.

#### Scenario: Damage after a hit
- **WHEN** a shot penetrates
- **THEN** the dialog asks for the damage under the dice of the shot

#### Scenario: A long attack ends
- **WHEN** the steps of an attack do not fit in the dialog
- **THEN** it opens its result in sight
