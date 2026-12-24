# Spec Delta

## ADDED Requirements

### Requirement: To-hit of towed weapons can be tried out
The balance page SHALL let users edit the weight and the to-hit of each band of towed weapons, with a name in both languages. Drafts and files made before those bands MUST still be read, with the published bands
of towed weapons and the rest of their values as they were.

#### Scenario: Trying another weight
- **WHEN** a user raises the limit of the first band of towed weapons to 2 tonnes
- **THEN** the PaK 40 is shown with its to-hit going from 5 to 6

#### Scenario: Old draft
- **WHEN** a user returns to a draft saved when all the towed weapons had the same value
- **THEN** its other changes are still there and the towed weapons have the published bands
