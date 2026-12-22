# Spec Delta

## ADDED Requirements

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
