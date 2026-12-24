# Tasks

## 1. Rules

- [x] 1.1 Add the bonus to `battle.json` and its schema, and `commandOf`; verify with tests the limit of the distance, enemies, vehicles, the command itself, and a command that is shaken, disorganised, destroyed or has fled
- [x] 1.2 Apply it to the recovery of the command phase; verify that a 3+ needs a 2, that two commands do not add up, that casualties are not recovered, and that Reorganise has no bonus
- [x] 1.3 Raise `BATTLES_SCHEMA_VERSION` to 5 with `command` in the event `recover`; verify that versions 1 to 4 are read and that the new event is kept after reloading

## 2. Screen

- [x] 2.1 Explain the bonus in the dialog of the dice and in the log, in both languages; verify the texts with and without command

## 3. Rulebook

- [x] 3.1 Write the rule and an example in `chain-of-command.adoc`, and refer to it from `organization.adoc` and `round.adoc`; verify the value with `tests/data/battle-rules.test.ts`

## 4. Whole check

- [x] 4.1 Update `AGENTS.md`, that says that no rule uses the distance of command
- [x] 4.2 Run lint, unit tests, build and browser tests, and look at a recovery in command in the dialog
