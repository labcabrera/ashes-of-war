## ADDED Requirements

### Requirement: The bonus of command is explained
The dialog of the dice SHALL show the bonus of command of each unit that has it, and the log SHALL say which unit gave it. Battles saved before this rule MUST be readable, with their log as it was.

#### Scenario: Recovery in command
- **WHEN** a unit in command rolls to recover organisation
- **THEN** the dialog shows the bonus and what the die needs, and the log names the command unit

#### Scenario: Battle saved before the rule
- **WHEN** a battle with recoveries in its log, saved by an earlier version, is opened
- **THEN** its log is shown as it was
