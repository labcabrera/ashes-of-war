# unit-search Specification

## Purpose
Lets players find units in the catalogue by their characteristics and consult or share the results.

## Requirements

### Requirement: Search state is part of the address
Active filters, sorting, view and page SHALL be reflected in the page address, so that a search survives
navigation and can be shared.

#### Scenario: Returning from a profile
- **WHEN** a user filters by German tanks, opens a unit and goes back
- **THEN** the same filters and results are shown

#### Scenario: Invalid value in the address
- **WHEN** an address contains an unknown filter value
- **THEN** that value is ignored and the remaining filters apply

### Requirement: Year filter excludes unavailable units
Units that were not available in any year of the selected range SHALL be excluded from results and counts.

#### Scenario: Early war search
- **WHEN** a user selects the years 1939 to 1941
- **THEN** a unit available from 1943 is not listed or counted

### Requirement: Units can be found by weapon
Users SHALL be able to filter units by a weapon they carry.

#### Scenario: Filtering by gun
- **WHEN** a user filters by the weapon 8.8 cm KwK 36 L/56
- **THEN** only units that carry it are listed

### Requirement: Results can be sorted
Users SHALL be able to sort results by name, cost, frontal armour, road speed and best penetration, in both
directions. Units without the chosen value MUST appear last.

#### Scenario: Sorting by armour
- **WHEN** a user sorts by frontal armour in descending order
- **THEN** the best protected units come first and units without armour come last

### Requirement: Units can be found by keyword
Users SHALL be able to filter units by one or more keywords, and units with any of them MUST be listed. A keyword that
carries a value, such as a transport capacity, MUST be one option that finds all its values.

#### Scenario: Filtering by transport
- **WHEN** a user filters by Transport
- **THEN** the units with Transport (10) and Transport (12) are listed

#### Scenario: Two keywords
- **WHEN** a user filters by Medic and Sniper
- **THEN** the units with either of them are listed
