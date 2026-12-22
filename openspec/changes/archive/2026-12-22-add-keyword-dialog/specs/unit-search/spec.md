# Spec Delta

## ADDED Requirements

### Requirement: Units can be found by keyword
Users SHALL be able to filter units by one or more keywords, and units with any of them MUST be listed. A keyword that
carries a value, such as a transport capacity, MUST be one option that finds all its values.

#### Scenario: Filtering by transport
- **WHEN** a user filters by Transport
- **THEN** the units with Transport (10) and Transport (12) are listed

#### Scenario: Two keywords
- **WHEN** a user filters by Medic and Sniper
- **THEN** the units with either of them are listed
