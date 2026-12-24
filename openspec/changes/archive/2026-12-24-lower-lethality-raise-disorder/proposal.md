## Why

Units are destroyed too quickly. Between two computers of the normal level, each side loses 39 % of its cost in a battle. A critical hit removes a whole tank, and once a squad has lost its 6 points of
organisation every failed check is a casualty. Organisation hardly matters: a penetration costs 1 point, and after the command phase units have only 0.5 points lost on average.

The owner wants fewer units destroyed and more damage to organisation, and has chosen the moderate variant among those measured.

## What Changes

| | Now | Proposed |
| --- | --- | --- |
| Check of infantry or a crew failed with a 1 | 2 points of organisation and a casualty | 3 points, and a casualty only if 3 or more were already lost |
| Check failed with 6 points already lost | A casualty | Nothing, unless it is a 1 |
| Superficial damage (up to 6) | D3 hit points, 1 of organisation | 1 hit point, 1 of organisation |
| Normal damage (7 to 10) | D6 + 3 hit points, 1 of organisation | D3 + 1 hit points, 2 of organisation |
| Critical damage (over 10) | Destroyed | D6 + 3 hit points, 3 of organisation |
| Recovery in the command phase | One die for each point lost | One die for every two, rounded up |

- The computer counts the new results when it values its shots.
- The dialog, the log, the rulebook and the wiki give the new results.
- The log saves the organisation that each penetration takes: version 9 of the saved battles. Battles from before go on with the new rules, and their log stays as it was.

To-hit, cover, saves, penetration, light fire against vehicles without armour, morale, costs and points do not change.

## Capabilities

### Modified Capabilities

- `battle-rules`: damage of vehicles, casualties of infantry and crews, and recovery.
- `battle-play`: rolls of critical and superficial hits, and their texts in the log.

## Impact

`battle.json` with its schema and types, `fire.ts`, `orders.ts`, `opponent/average.ts`, `store.ts`, the texts of the roll dialog and the log in both languages, the rulebook, the wiki, `docs/balance.md`,
`AGENTS.md` and the tests. The ruleset and the costs do not change, so saved lists show no notice.
