## Why

Battles are decided only by the cost destroyed. Nothing makes a side advance, so whoever is ahead can stay in cover, and the computer does it too. Objectives give a reason to move, and to take and hold ground.

## What Changes

- When a battle is prepared, a layout of objectives is chosen beside the map, between several symmetric ones, and also the number of turns. The layout is seen on the map before starting.
- A side controls an objective with more units than the rival within 6 inches, without counting shaken ones.
- Each side scores in its own turn, for each objective: 10 points if it controls it when its command phase starts, 3 if it controls it when its turn ends, and 5 more if the rival controlled it when the turn started and no longer does.
- Destroying a unit gives 1, 2 or 3 points, for a low, medium or high cost.
- The side with more points after the last turn wins. It is the only way of playing: the cost destroyed no longer decides.
- A side without units does not end the battle: the other one goes on scoring until the last turn.
- The objectives are drawn on the table with who controls them. A button shows and hides their range.
- The points of both sides are always in sight, with where they come from, and each score appears in the log.
- The computer goes for the objectives, holds them and disputes them, at its current levels.

Left out: placing objectives by hand, objectives in saved maps, asymmetric missions, and the hard level of the computer.

## Capabilities

### New Capabilities

- `battle-opponent`: what the computer does with objectives. The rest is in the change `add-computer-opponent`, still open.

### Modified Capabilities

- `battle-rules`: control of objectives, points and who wins.
- `battle-play`: choice of the layout, objectives and range on the table, points of each side, and the result.

## Impact

- `src/data/battle.json` gets the range and the points, and a new `src/data/objectives.json` the layouts. Both are drafts of the owner.
- `src/domain/battle`: new `objectives.ts`; `orders.ts` scores and decides the result.
- Saved battles go from version 7 to 8. Those from before go on without objectives, and end as they would have. The plan of the hard level, if it is saved, will need version 9.
- `BattleSetup`, `BattleBar`, `BattleTable`, `TableTools`, `BattleResultPanel`, the log and the display settings.
- `round.adoc` and `missions.adoc` of the rulebook, the wiki, `AGENTS.md` and `docs`.
- The ruleset version does not change: it follows the values and costs of units.
