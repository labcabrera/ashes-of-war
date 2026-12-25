# company-catalogue Specification

## Purpose
Describes the company types players can field, which units qualify for each of their slots and how their structure
is shown.

## Requirements

### Requirement: Company types consist of slots and groups
A company type SHALL consist of slots, filled with units, and groups, which contain slots or other groups. Each one
has a minimum and a maximum. It is mandatory up to its minimum and optional from there to its maximum.

#### Scenario: Optional third section
- **WHEN** a company type has between two and three sections
- **THEN** two sections are mandatory and the third is optional

### Requirement: Units qualify for slots by role or type
A slot SHALL accept units by role, by type or by both, and a unit MUST meet every criterion the slot states.
Only units of the faction of the company qualify.

#### Scenario: New unit with a known role
- **WHEN** a German unit with the role `machine-gun` is added to the catalogue
- **THEN** it is offered in every German machine-gun slot without editing any company

#### Scenario: Unit with another role
- **WHEN** a slot accepts the role `command`
- **THEN** a sniper of the same faction does not qualify

### Requirement: Slots can list exceptions
A slot SHALL be able to include or exclude particular units by id, regardless of its other criteria.

#### Scenario: Excluded unit
- **WHEN** a slot accepts tanks and excludes one of them
- **THEN** every other tank of the faction qualifies and that one does not

### Requirement: Company data is validated
The checks of the project SHALL fail when a slot has no qualifying unit, when it refers to an unknown unit or when an
infantry unit has no role. Changes in the units that qualify for each slot MUST be visible in review.

#### Scenario: Slot nobody can fill
- **WHEN** a slot accepts a role that no unit of its faction has
- **THEN** the checks fail and name the company and the slot

### Requirement: Company structure is shown as a diagram
A company type SHALL be shown as a tree of connected boxes. Mandatory and optional boxes MUST differ in colour and
also in a way that does not depend on colour. The diagram MUST be usable on a phone and with a screen reader.

#### Scenario: Telling slots apart in black and white
- **WHEN** a company is viewed without colour
- **THEN** mandatory and optional boxes can still be told apart

### Requirement: Boxes carry a NATO-style symbol
Every box of the diagram that takes units SHALL show a NATO-style symbol. Each unit type and each infantry role
MUST have its own symbol, all drawn in the same style and with a text equivalent.

#### Scenario: Infantry slots with different roles
- **WHEN** a company has headquarters, machine-gun and mortar slots
- **THEN** each one shows a different symbol

#### Scenario: Slot with a unit
- **WHEN** a slot that accepts several types holds a unit
- **THEN** its box shows the symbol of that unit

### Requirement: Draft companies are identified
Company types whose composition has not been reviewed SHALL be shown as drafts.

#### Scenario: Example company
- **WHEN** a user opens an example company
- **THEN** the page says that its composition is a draft

### Requirement: The United States has an infantry company
The catalogue SHALL have an American rifle company with a mandatory headquarters, two or three rifle platoons and optional support weapons, and with at least one unit of its faction for each of its places.

#### Scenario: Headquarters of an American company
- **WHEN** a player adds an American rifle company to a list
- **THEN** its headquarters place offers the American command unit

#### Scenario: Support weapons
- **WHEN** a player fills the machine-gun and mortar places
- **THEN** each one offers the American team of that kind

### Requirement: Every company has a headquarters
Every company type SHALL start with a headquarters, a mandatory group with one mandatory place that gives the HQ ability. In companies of infantry only units of the HQ kind MUST qualify for it, and in those of tanks, one of their tanks. Each section of infantry MUST have an optional place of HQ, and platoons of tanks MUST NOT have any.
Lists saved before it existed MUST keep all their units.

#### Scenario: Tank company
- **WHEN** a player adds a tank company to a list
- **THEN** its headquarters asks only for a command tank, and its platoons have no place of HQ

#### Scenario: Section without an HQ
- **WHEN** a player leaves the place of HQ of a section of infantry empty
- **THEN** the company has nothing missing because of it

#### Scenario: List saved before
- **WHEN** a list with a command unit placed directly in its company is loaded
- **THEN** the unit is in the headquarters, and the points are the same

### Requirement: The support of a company is shown last
The diagram of a company SHALL show its headquarters first, then its platoons, and last the support units that do not belong to any of them.

#### Scenario: Infantry company
- **WHEN** a player opens a company with machine guns and mortars as support
- **THEN** they are after the last platoon
