# Proposal

## Why

Cover only halves the losses of infantry, and it reduces suppression as much as casualties. The owner wants battles of 5 or 6 turns where infantry in the open is cut down by machine guns, infantry in
cover is very hard to kill, and automatic weapons can still suppress it. To-hit and ballistic cannot give this, because they change casualties and organisation in the same proportion.

The values come from a study with the battle engine, approved by the owner.

## What Changes

- Infantry without cover is hit with +1, and with **+4 by the automatic fire of machine guns**. Infantry that dashes keeps its +3. These bonuses are not added together.
- A natural 1 in a resilience check costs 2 points of organisation instead of 1.
- Cover gives a **save** against each casualty: 3+ in light cover, 2+ in heavy or fortified cover. The organisation is lost anyway.
- Automatic fire ignores up to 4 points of the cover of infantry and crews when hitting.
- High explosive makes the save 1 point harder. At 8 inches or less there is no save.
- Battles last **6 turns instead of 8**.
- The ballistic of the M1 Garand goes from +2 to +1. With two shots for each rifle, its squads would kill more than a machine gun team.
- The rulebook, the dialog of the dice and the log explain the new rules.

Out of scope, each for its own change:

- Objectives on the map that give points. The owner wants them, because these rules reward staying in cover.
- Reviewing the ready-made maps, so that they have covered ways to advance.
- Costs of units, and the to-hit of vehicles.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `battle-rules`: hitting infantry in the open, saves, automatic fire, lost organisation and number of turns.
- `battle-play`: saves in the dialog and the log, and battles saved before the change.

## Impact

- `src/data/battle.json`, `src/data/ruleset.json` (version) and the Garand in `src/data/weapons/united-states`.
- `src/domain/battle` (`fire`, `dice`, `schema`, `store`, `types`), `src/components/battle` and `src/utils/battleText.ts`.
- The saved format of battles goes from version 2 to 3. Lists and maps do not change.
- Chapters `shooting`, `light-fire`, `heavy-fire`, `organization`, `movement` and `round` of the rulebook, and both translation files.
- The averages approved in `tests/domain/battle/battle.test.ts` and `tests/fixtures/catalogue-values.txt`.
