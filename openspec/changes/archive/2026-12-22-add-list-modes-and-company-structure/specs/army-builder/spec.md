# Spec Delta

## ADDED Requirements

### Requirement: Lists have a mode
Users SHALL choose between free and companies mode when they create a list.

#### Scenario: Free list
- **WHEN** a user creates a list in free mode
- **THEN** units are added directly to it and no company or slot is shown

#### Scenario: List of companies
- **WHEN** a user creates a list in companies mode
- **THEN** companies of the faction of the list can be added, including several of the same type

### Requirement: Free lists can become lists of companies
Users SHALL be able to change a free list to companies mode without losing units.

#### Scenario: Changing the mode
- **WHEN** a user changes a free list with five units to companies mode
- **THEN** the five units are in a free company and other companies can be added

### Requirement: Free companies have no structure
In companies mode, users SHALL be able to add free companies, which take any unit of the faction and have no slots.

#### Scenario: Unit outside any company type
- **WHEN** a user adds a unit to a free company
- **THEN** it counts towards the points and resources and causes no structure error

### Requirement: Slots are filled from the company structure
The builder SHALL show the structure of each company and let users fill, change or empty each slot. Only qualifying
units available in the year of the list are offered.

#### Scenario: Choosing a unit
- **WHEN** a user selects an empty machine-gun slot in a list set in 1943
- **THEN** only units that qualify for it and were available in 1943 are offered

#### Scenario: No unit available
- **WHEN** no qualifying unit was available in the year of the list
- **THEN** the selector says so

### Requirement: Groups are added as a whole
A new company SHALL start with its mandatory groups. Users can add groups up to the maximum and remove those above
the minimum. Removing a group that holds units MUST ask for confirmation.

#### Scenario: Adding an optional section
- **WHEN** a user adds the optional third section
- **THEN** it appears with its own mandatory slots empty

## MODIFIED Requirements

### Requirement: Companies are checked against their rules
The builder SHALL show as an error every mandatory slot that is empty, on the slot, on its company and in a summary
of the list. A unit that does not qualify for its slot MUST be shown as a warning. Neither prevents saving, exporting
or printing the list.

#### Scenario: Missing mandatory unit
- **WHEN** a company type requires one headquarters and the company has none
- **THEN** the builder shows that slot as incomplete and the list is still saved

#### Scenario: Finding what is missing
- **WHEN** a list has incomplete companies
- **THEN** the summary names each missing slot and leads to it

#### Scenario: Units in the wrong section
- **WHEN** one section has more squads than its minimum and another has none
- **THEN** the empty section is still incomplete

#### Scenario: Optional slots
- **WHEN** only optional slots are empty
- **THEN** the company is shown as complete

#### Scenario: Company without a type
- **WHEN** a company is a free company
- **THEN** no slot checks are shown for it

### Requirement: Lists can be printed
The builder SHALL offer a printable view of a list with its structure, points, resources and unit profiles. It MUST
state which mandatory slots are empty.

#### Scenario: Printing a list
- **WHEN** a user opens the printable view
- **THEN** it shows the list without navigation or editing controls

#### Scenario: Printing an incomplete list
- **WHEN** a printed company lacks a mandatory unit
- **THEN** the printable view shows that slot as missing
