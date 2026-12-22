# army-builder Specification

## Purpose
Lets players compose army lists in the browser within the points, resource and company limits of the game.

## Requirements

### Requirement: Resource limits scale with the list size
Resource limits SHALL be calculated from the points of the list and the rates of its faction. Factions
without their own rates use the common ones, never those of another faction.

#### Scenario: Doubling the points
- **WHEN** two lists of the same faction have 500 and 1000 points
- **THEN** the second has twice the resource limits, subject to rounding

#### Scenario: Faction without its own rates
- **WHEN** a list is created for a faction without specific rates
- **THEN** the common rates are applied

### Requirement: Companies are checked against their rules
A company SHALL be able to follow a company type. The builder MUST show which of its slots are below the
minimum or above the maximum, without preventing the user from saving the list.

#### Scenario: Missing mandatory unit
- **WHEN** a company type requires one headquarters and the company has none
- **THEN** the builder shows that slot as incomplete and the list is still saved

#### Scenario: Company without a type
- **WHEN** a company does not follow a company type
- **THEN** no slot checks are shown for it

### Requirement: Limit violations are visible
The builder SHALL show when a list exceeds its points or any resource limit.

#### Scenario: Too much fuel
- **WHEN** the units of a list need more fuel than its limit
- **THEN** the builder marks fuel as exceeded

### Requirement: Units can be found when adding them
When adding units, users SHALL be able to search by name, filter by type and, if the list has a year, see only
the units available in it. Several units can be added without reopening the selector.

#### Scenario: List set in 1941
- **WHEN** a user adds units to a list with the year 1941
- **THEN** units first available after 1941 are not offered

### Requirement: Lists can be managed safely
Users SHALL be able to duplicate a list and MUST confirm before a list is deleted.

#### Scenario: Cancelling a deletion
- **WHEN** a user asks to delete a list and cancels
- **THEN** the list is kept

### Requirement: Lists can be printed
The builder SHALL offer a printable view of a list with its structure, points, resources and unit profiles.

#### Scenario: Printing a list
- **WHEN** a user opens the printable view
- **THEN** it shows the list without navigation or editing controls
