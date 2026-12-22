# historical-catalogue Specification

## Purpose
Defines the historical reference data held for each unit and weapon, so that game values can be calculated
from facts that are sourced, validated and independent of the current balance.

## Requirements

### Requirement: Historical data is kept apart from game values
Every unit and weapon entry, including infantry, SHALL keep historical data separate from hand-written game
values. An entry MUST NOT contain a stored copy of a value that the ruleset calculates.

#### Scenario: Entry contains a calculated value
- **WHEN** a vehicle entry with historical armour also stores its game armour as a plain value
- **THEN** validation fails and names the entry and the field

### Requirement: Entries are validated
The system SHALL validate every catalogue entry, company, army type and the ruleset against one schema per
kind. All errors MUST be reported together, each naming the entry and the field.

#### Scenario: Several invalid entries
- **WHEN** a towed weapon lacks its cost and a company refers to an unknown unit
- **THEN** validation fails with one message for each problem

### Requirement: Historical data has a source
Every entry with historical data SHALL state its source and the date of its last review.

#### Scenario: Missing source
- **WHEN** an entry has historical data without a source
- **THEN** validation fails and names the entry

### Requirement: Service years agree with production
A unit's first available year MUST lie within its historical production years when both are recorded.

#### Scenario: Unit available before it was built
- **WHEN** an entry is available from 1942 and its production started in 1944
- **THEN** validation fails and names the entry
