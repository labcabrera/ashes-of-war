# Proposal

## Why

On a real table it is easier to count the organisation that a unit has lost, with counters beside it, than the one it has left. The rulebook already works like that in all its effects, but its chapter of organisation mixes both
ideas ("0 is perfect", but also "a value of energy that is recovered"), and the application draws the opposite: the points that are left. A player who learns on the screen counts backwards on the table.

The analysis is in `docs/reports/propuesta-organizacion-contadores.md`, which is not in the repository.

## What Changes

- The rulebook explains organisation as **counters of points lost**: blue ones, which can be recovered, and red ones for the casualties of infantry, which count as lost organisation and stay.
- The rulebook always says "points of organisation lost". The name of the value does not change.
- The table and the panel of a battle show the same **counters instead of the bar of organisation**. A unit that has lost nothing has none.
- Infantry shows its hit points with its red counters, without a bar. Vehicles and towed weapons keep theirs.
- The pending notes about how to count and how many dice are rolled to recover are closed: **one die for each point lost**, as now.

No result of a battle changes: neither rolls, nor modifiers, nor data, nor saved battles.

Out of scope: the bonus to recover near a command, commands for the other factions, and any other rule of the chain of command. They will be another change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `battle-play`: counters on the table and in the panel instead of the bar of organisation.
- `battle-rules`: how the lost organisation is counted, on the table and in the rulebook.

## Impact

- `public/content/rules/es`: `organization.adoc` above all, `unit-profile.adoc` and `discussions.adoc`, and the words of `light-fire`, `heavy-fire`, `morale`, `movement`, `shooting` and `actions`. The summary of the wiki, `how-shooting-works.adoc`, already counts points lost.
- `src/components/battle`: `UnitBars` and `BattleUnits`. Texts of `battle.bar` in both translation files.
- `tests/components/UnitBars.test.tsx`, `tests/data/battle-rules.test.ts` and `e2e/battles.spec.ts`, which look for the bar.
- `AGENTS.md`, which describes the bar.
