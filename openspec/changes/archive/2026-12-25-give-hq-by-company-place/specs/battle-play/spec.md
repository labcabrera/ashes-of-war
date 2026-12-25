## MODIFIED Requirements

### Requirement: Command range on the table
A button over the table SHALL show and hide how far the units of both sides with the HQ ability are in command, and the choice MUST be remembered. The ranges of each side MUST NOT be told apart only by colour, and MUST NOT get in
the way of the pointer.

#### Scenario: Moving the headquarters
- **WHEN** a player with the ranges shown moves the HQ of a company with a radio
- **THEN** its circle of 24 inches moves with it

## ADDED Requirements

### Requirement: HQs are told apart on the table
A unit with the HQ ability SHALL have a mark with those letters on the table, and its panel MUST say which HQ it is and its distance.

#### Scenario: Command tank among others
- **WHEN** a side has three tanks of the same model and one is the HQ of its company
- **THEN** only that one has the mark

### Requirement: Battles from before the HQ ability go on
Battles saved when HQ was a keyword SHALL be readable, and their command units MUST have the ability of the HQ of a company.

#### Scenario: Battle with a command unit
- **WHEN** a battle with a Kompanietrupp, saved by an earlier version, is opened
- **THEN** it goes on helping the infantry near it
