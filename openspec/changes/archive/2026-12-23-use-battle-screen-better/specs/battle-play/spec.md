## ADDED Requirements

### Requirement: The current phase is always seen
A battle in progress SHALL show its phases as steps over the table, with the current one marked by more than its colour, together with the turn, the side that plays and the player of its list if
it has one. The name of the battle MUST NOT take room over the table.

#### Scenario: Going on to the next phase
- **WHEN** a player goes from movement to actions
- **THEN** the step of the movement is marked as done and that of the actions as the current one

### Requirement: Units to deploy are beside the table
During the deployment the units of each side that are not on the table SHALL be shown with their photograph and their name at a different side of it. Only those of the side that deploys can be
used.

#### Scenario: Turn of the other side
- **WHEN** side A confirms a unit
- **THEN** the units of side B can be dragged to the table, and those of side A can only be seen
