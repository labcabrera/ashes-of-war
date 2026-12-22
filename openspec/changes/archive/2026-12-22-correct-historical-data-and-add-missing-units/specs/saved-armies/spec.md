# Spec Delta

## ADDED Requirements

### Requirement: Corrections of the catalogue are announced
When catalogue data changes the cost of published units, lists last edited before the change SHALL show the same
notice as lists made with an earlier ruleset. The units, quantities and structure of the list MUST NOT change.

#### Scenario: List with corrected units
- **WHEN** a user opens a list with T-34 tanks last edited before their armour was corrected
- **THEN** the builder shows the notice and the new points, and the list keeps every unit
