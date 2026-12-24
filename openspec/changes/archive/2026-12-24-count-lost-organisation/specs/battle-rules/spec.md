# Spec Delta

## ADDED Requirements

### Requirement: Organisation is counted by what is lost
The rulebook and the application SHALL count organisation by the points lost, from 0 to 6, and never by those that are left. The rulebook MUST explain how to do it with counters: one for each point lost and, in infantry, one of another colour for each casualty,
which counts as a point lost and is never recovered. Recovering MUST roll one die for each point lost, casualties included. Counting this way MUST NOT change any result.

#### Scenario: Check failed with a natural 1
- **WHEN** a squad without cover that has lost nothing fails a check with a 1
- **THEN** it takes one counter of organisation and one of casualty: 2 points lost and one hit point less

#### Scenario: Casualty with 6 points lost
- **WHEN** a squad with 6 points lost, not all of them casualties, has another casualty
- **THEN** a counter of organisation is changed for one of casualty, and it still has 6 points lost

#### Scenario: Dice to recover
- **WHEN** a squad with four counters of organisation and one of casualty recovers
- **THEN** it rolls five dice, and can remove four counters at most
