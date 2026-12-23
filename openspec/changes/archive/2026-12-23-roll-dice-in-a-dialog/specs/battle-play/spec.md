## ADDED Requirements

### Requirement: Dice are rolled by the players
When something needs dice, the application SHALL open a dialog that says what they are for and what each one needs, and the player SHALL choose between rolling them at random and entering the results.
The results MUST be shown as faces of a six-sided die, with a sign other than colour for those that pass, fail or are rolled again. Everything MUST be possible with the keyboard.

#### Scenario: Real dice
- **WHEN** a player enters a 5 for a shot that needs 3 or more
- **THEN** the die is shown with its five pips as a pass, and the battle goes on with that result

#### Scenario: Sixes
- **WHEN** some shots roll a 6
- **THEN** the dialog asks for those dice again

#### Scenario: Leaving a roll
- **WHEN** a player closes the dialog of a shot before rolling
- **THEN** nothing has been fired, and once a group has been rolled the dialog can no longer be closed

#### Scenario: Nothing to roll
- **WHEN** a command phase starts and no unit has to check its morale or recover
- **THEN** no dialog is shown
