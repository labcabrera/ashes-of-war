# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Resolving unit ids preserves the rest of the army
The system SHALL change only the unit reference when it resolves a renamed id. Quantities and custom labels MUST be
preserved. The place of the unit changes only as described for the conversion of earlier lists.

#### Scenario: Unit with a custom label
- **WHEN** a stored army contains a renamed unit that the user labelled "Guards spearhead"
- **THEN** the unit keeps the label "Guards spearhead" and its quantity
