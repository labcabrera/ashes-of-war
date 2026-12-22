# saved-armies Specification

## Purpose
Keeps the armies that users have saved in the browser or exported to a file usable when the unit catalogue
changes between application versions.

## Requirements

### Requirement: Renamed units are recognised in stored armies
The system SHALL resolve every unit id published in release 0.1.1 that has since been renamed to the
corresponding current catalogue unit when loading armies from browser storage, for every supported storage
version.

#### Scenario: Army saved with release 0.1.1
- **WHEN** a user opens the army builder with a stored army containing 2 units with id `soviet-is-2`
- **THEN** the army contains 2 IS-2 units linked to the current catalogue entry `soviet-union-is-2`

#### Scenario: Renamed unit counts towards the budget
- **WHEN** the budget is calculated for a loaded army that was saved with a renamed unit id
- **THEN** the unit's current points and resource costs, multiplied by its quantity, are included in the totals

#### Scenario: Army saved in the oldest storage version
- **WHEN** a stored version 1 army contains a renamed unit id
- **THEN** the migrated army contains the current unit with the same quantity

#### Scenario: Army already in the current storage version
- **WHEN** an army stored in the current version still contains a renamed unit id
- **THEN** the unit is resolved to its current catalogue entry

### Requirement: Renamed units are recognised in imported armies
The system SHALL apply the same unit id resolution when a user imports an exported army file.

#### Scenario: Importing a file exported by release 0.1.1
- **WHEN** a user imports an army file that contains the unit id `panzergrenadier-squad`
- **THEN** the imported army contains the current unit `german-panzergrenadier-squad` with the same quantity

### Requirement: Resolving unit ids preserves the rest of the army
The system SHALL change only the unit reference when it resolves a renamed id. Quantities, custom labels and
the organisation hierarchy MUST be preserved.

#### Scenario: Unit with a custom label
- **WHEN** a stored army contains a renamed unit that the user labelled "Guards spearhead"
- **THEN** the unit keeps the label "Guards spearhead", its quantity and its parent formation

### Requirement: Units with unknown ids are preserved
The system SHALL keep a unit whose id matches neither the current catalogue nor a known rename, without
altering it and without discarding the army.

#### Scenario: Unknown unit id
- **WHEN** a stored army contains a unit with id `unit-that-never-existed`
- **THEN** the army is loaded and still contains that unit with its original id, label and quantity

### Requirement: Lists record the ruleset they were made with
A list SHALL record the ruleset version in use when its contents were last edited. When it is opened with a
different version, the user MUST be told that its points may have changed.

#### Scenario: Costs changed since the last edit
- **WHEN** a user opens a list edited with an earlier ruleset version
- **THEN** the builder shows a notice and the points calculated with the current ruleset

#### Scenario: List from an earlier application version
- **WHEN** a stored list has no ruleset version
- **THEN** it is loaded with all its units and shown with the same notice

### Requirement: Failed saves are reported
The system SHALL tell the user when a change could not be saved in the browser.

#### Scenario: Storage is full
- **WHEN** the browser rejects a save because its storage is full
- **THEN** the user sees that the change was not saved and is offered an export of the list

### Requirement: All lists can be backed up
Users SHALL be able to export all their lists to one file and import it again. Importing MUST add the lists
without replacing existing ones.

#### Scenario: Restoring a backup
- **WHEN** a user with one list imports a backup with three lists
- **THEN** the user has four lists

### Requirement: Unreadable stored data is not overwritten
Stored data that the system cannot interpret SHALL be preserved until the user decides to discard it.

#### Scenario: Data from a newer application version
- **WHEN** the stored lists have an unknown version
- **THEN** the user is informed, can download the original data, and it is not overwritten automatically
