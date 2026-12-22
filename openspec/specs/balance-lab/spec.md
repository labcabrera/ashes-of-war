# balance-lab Specification

## Purpose
Lets the game designers try out balance coefficients in the browser and see their effect on the whole
catalogue before adopting them.

## Requirements

### Requirement: Coefficients can be tried out
The balance page SHALL let users edit ruleset coefficients and show the resulting values immediately. Edits
MUST NOT affect the catalogue, the army builder or saved lists.

#### Scenario: Trying a new coefficient
- **WHEN** a user changes the armour scale on the balance page
- **THEN** the page shows the new armour values and the unit catalogue still shows the published ones

### Requirement: Effects are compared with the published ruleset
The page SHALL list the units and weapons whose values change, with the published value, the new value and the
difference, and SHALL allow filtering them by faction and type.

#### Scenario: No effective change
- **WHEN** the edited coefficients equal the published ones
- **THEN** the page states that no unit changes

### Requirement: A draft can be kept, exported and imported
The page SHALL keep the draft in the browser, export it as a ruleset file that the project can adopt as is,
and import such a file. A draft can be discarded.

#### Scenario: Returning to a draft
- **WHEN** a user edits a coefficient, closes the page and opens it again
- **THEN** the edited coefficient is still there

#### Scenario: Importing an invalid file
- **WHEN** a user imports a file that is not a valid ruleset
- **THEN** the page explains the problem and keeps the current draft
