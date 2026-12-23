## ADDED Requirements

### Requirement: Lists have a player
The settings of a list SHALL include the name of its player, which is optional and is shown with the list and when printing it. Lists saved without it MUST be read as they were.

#### Scenario: List of an earlier version
- **WHEN** a user opens the application with lists saved before players had a name
- **THEN** the lists are the same, without a player
