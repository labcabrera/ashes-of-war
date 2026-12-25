## MODIFIED Requirements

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
