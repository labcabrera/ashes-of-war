## ADDED Requirements

### Requirement: Free weapons are marked before shooting
In a vehicle with a main gun, the list of weapons SHALL mark those that fire with the main gun without a penalty, with an icon and a text. When the chosen targets make it fire everything, the list MUST say so and MUST give the chances with the penalty, before shooting.
The dialog of the dice and the log MUST show the penalty as one more modifier.

#### Scenario: Coaxial machine gun added
- **WHEN** the main gun of a Tiger I has a target and the player gives another one to the coaxial machine gun
- **THEN** the list warns of the -2 to every weapon, and the chance of the main gun goes down

#### Scenario: Target taken away
- **WHEN** the player takes the target of the coaxial machine gun away
- **THEN** the warning disappears and the main gun has its previous chance

### Requirement: Sixes are repeated once
The dialog SHALL ask at most twice for the dice of a shot. The second die MUST be shown as final, also when it is a 6.

#### Scenario: Two sixes in the dialog
- **WHEN** a player enters a 6 and then another 6 for a shot
- **THEN** the dialog goes on to the effects of the shot, with a total of 12
