## ADDED Requirements

### Requirement: The computer plays for the objectives
The computer SHALL count the points that a place can win or lose, together with the fire given and received. Its weight for each level MUST be in the data file of the levels. Without enemies left, it goes on moving to score.

#### Scenario: Free objective
- **WHEN** a unit can reach an objective that nobody controls, without enemies in sight
- **THEN** it goes there

#### Scenario: Last unit on an objective
- **WHEN** a unit is the only one that keeps an objective, and another place is only a little better to shoot
- **THEN** it stays
