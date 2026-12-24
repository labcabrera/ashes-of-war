# Proposal

## Why

Infantry and towed guns have the same to-hit, 7, so a squad is as hard to hit as an anti-tank gun, and in the open machine guns hit a squad more easily than a gun. The band of 30 tonnes also gives
different values to vehicles that are almost equal, such as the T-34/76 of 1942 (28.5 t) and of 1943 (30.9 t).

The values come from a study with the battle engine, approved by the owner.

## What Changes

- The to-hit of infantry goes from 7 to **8**.
- The to-hit of towed weapons depends on their weight: **6** up to 0.7 tonnes, **5** up to 3 tonnes and **4** for heavier ones. It was 7 for all.
- Vehicles up to **35 tonnes** have a 5. The band of 40 tonnes with a 4 disappears, and heavier vehicles keep their 3. Ten vehicles go from 4 to 5: the six Shermans, the T-34/76 of 1943, the
  T-34-85, the SU-100 and the SU-122.
- The bonuses against infantry go up by 1, so that infantry in the open is hit as before: **+2** in the open, **+5** for the automatic fire of machine guns and **+4** when it dashes.
- The ballistic of the 57 mm ZiS-2 goes from +2 to **+3**.
- The rulebook gives the new values, with its examples calculated again.

Out of scope:

- Costs. To-hit and ballistic are not part of their formula, and the cost of towed guns is written by hand: the owner will review it after playing.
- The ballistic of the KwK 37 L/24, which the owner may lower later.
- Telling low vehicles from tall ones. It needs heights, which the data does not have.
- Objectives on the map.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `game-ruleset`: to-hit by type and weight.
- `battle-rules`: bonuses against infantry in the open and when it dashes.
- `battle-play`: bonuses shown when choosing between modes.
- `balance-lab`: bands of towed weapons, and drafts saved before them.

## Impact

- `src/data/ruleset.json` (values and version), `src/data/battle.json` and the ZiS-2 in `src/data/weapons/soviet-union`.
- `src/domain/schema/ruleset.ts`, `src/domain/ruleset/to-hit.ts`, `src/hooks/useRulesetDraft.ts`, `src/components/balance/RulesetEditor.tsx` and both translation files.
- Chapters `shooting`, `light-fire`, `unit-profile` and `movement` of the rulebook.
- Tests with those values, among them `tests/fixtures/catalogue-values.txt` and the averages approved in `tests/domain/battle/battle.test.ts`.
- The saved format of lists, maps and battles does not change. Lists and battles made before show the notice that the rules have changed.
