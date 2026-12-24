# Tasks

## 1. Rules

- [x] 1.1 Add `penetrationDie` to `battle.json` and its schema, and the roll to `strikeArmour`, without a die against targets with no armour; verify with tests a hit that goes through only thanks to the die, one that is stopped because of it, and an unarmoured target
- [x] 1.2 Change the damage: D3, D6+3 and destroyed; verify each level, that a critical hit rolls no hit points and that it destroys whatever is left
- [x] 1.3 Update the averages of the duels and the tests that suppose fixed penetration; verify that they agree with the table of `proposal.md` within 10 %
- [x] 1.4 Raise `BATTLES_SCHEMA_VERSION` to 4; verify that battles of versions 1, 2 and 3 with hits on armour in their log are read, and that one with the die is kept after reloading

## 2. Screen

- [x] 2.1 Add the step to the dialog, with what is added to the die and what it needs; verify with a component test and a browser test, with dice entered by hand
- [x] 2.2 Show what a D3 is worth and the hits that destroy, in the dialog and in the log
- [x] 2.3 Show the die in the log and in the choice of profile, in both languages; verify the text of hits with and without a die

## 3. Rulebook

- [x] 3.1 Update the penetration, its example and the one of the damage in `heavy-fire.adoc`; verify every sum of the examples with the catalogue
- [x] 3.2 Check the value of the die and the damage in the rulebook and in the wiki with `tests/data/battle-rules.test.ts`

## 4. Whole check

- [x] 4.1 Update `AGENTS.md` if any of its statements changes
- [x] 4.2 Run lint, unit tests, build and browser tests, and look at an attack on a vehicle in the dialog
