# Spec Delta

## ADDED Requirements

### Requirement: Units have a short name
A unit entry SHALL be able to have a short name, of 14 characters at most, for where there is little room. It MUST have one when its name is longer than that, and two units of a faction MUST NOT share it.
A unit without a short name is shown with its name.

#### Scenario: Long name without a short one
- **WHEN** a unit called "Wehrmacht Grenadier Squad" is added without a short name
- **THEN** the tests of the catalogue fail and name the unit
