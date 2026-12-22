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
The system SHALL change only the unit reference when it resolves a renamed id. Quantities and custom labels MUST be
preserved. The place of the unit changes only as described for the conversion of earlier lists.

#### Scenario: Unit with a custom label
- **WHEN** a stored army contains a renamed unit that the user labelled "Guards spearhead"
- **THEN** the unit keeps the label "Guards spearhead" and its quantity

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

### Requirement: Earlier lists are converted to the new structure
Lists saved or exported by any earlier version SHALL be converted when loaded. Every unit, its quantity and its label
MUST be kept, so the points of the list do not change. Names of platoons and sections are not kept.

#### Scenario: List without company types
- **WHEN** a list with at most one company, which follows no type, is loaded
- **THEN** it becomes a free list with all its units

#### Scenario: Several companies without a type
- **WHEN** a list with two named companies that follow no type is loaded
- **THEN** it becomes a list of companies with two free companies that keep their names

#### Scenario: Company with a type
- **WHEN** a company follows a type and its units qualify for its slots
- **THEN** the units are placed in those slots

#### Scenario: Units without a place
- **WHEN** a unit is outside any company, does not qualify for any slot or exceeds the maximum
- **THEN** it is moved to a free company called "Unassigned"

### Requirement: Companies of an unknown type are preserved
A company whose type no longer exists SHALL keep its units, which still count towards the points and resources.

#### Scenario: Removed company type
- **WHEN** a list contains a company whose type is not in the catalogue
- **THEN** its units are shown without structure together with a notice

### Requirement: Corrections of the catalogue are announced
When catalogue data changes the cost of published units, lists last edited before the change SHALL show the same
notice as lists made with an earlier ruleset. The units, quantities and structure of the list MUST NOT change.

#### Scenario: List with corrected units
- **WHEN** a user opens a list with T-34 tanks last edited before their armour was corrected
- **THEN** the builder shows the notice and the new points, and the list keeps every unit
