## ADDED Requirements

### Requirement: Every company has a headquarters
Every company type SHALL start with a headquarters, a mandatory group with one mandatory unit of the command role. Tank companies MUST also have their command tank in it. Lists saved before it existed MUST keep all their units, with those of the command in their new place.

#### Scenario: Tank company
- **WHEN** a player adds a tank company to a list
- **THEN** its headquarters asks for a command unit and a command tank

#### Scenario: List saved before
- **WHEN** a list with a command unit placed directly in its company is loaded
- **THEN** the unit is in the headquarters, and the points are the same

### Requirement: The support of a company is shown last
The diagram of a company SHALL show its headquarters first, then its platoons, and last the support units that do not belong to any of them.

#### Scenario: Infantry company
- **WHEN** a player opens a company with machine guns and mortars as support
- **THEN** they are after the last platoon
