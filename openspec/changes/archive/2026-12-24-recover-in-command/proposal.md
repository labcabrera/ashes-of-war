# Recover organisation better in command

## Why

The table already shows how far each command unit has others in command, but no rule uses it. The rulebook says that officers help their units to recover organisation, without saying how. The owner wants a bonus in the command phase.

## What Changes

- In the command phase, a unit in command adds **+1 to each of its recovery dice**. A unit that recovers with 4+ does it with 3+, and one with 3+ does it with 2+. A 1 always fails.
- A unit is in command when a friendly unit with `HQ X Y'` or `Section Command X Y'` is at Y inches or less, between centres: the circle that the table draws.
- **Infantry and towed weapons** receive it. Vehicles do not: the rulebook says that a sergeant of infantry does not command tanks.
- The command unit does not give it to itself, nor while it is shaken or has lost its 6 points of organisation. Two commands do not add up.
- The action Reorganise repeats the failed dice **without** the bonus, since it only belongs to the command phase.
- The dialog of the dice, the log and the rulebook say who gives the bonus.

Average points recovered by a unit that has lost 3, none of them casualties:

| Recover | Alone | In command |
|---|---|---|
| 3+ (German) | 2.0 | 2.5 |
| 4+ (Soviet and American) | 1.5 | 2.0 |

**Only Germany can use it for now**: the Kompanietrupp (`HQ 3 16'`) is the only unit with a command keyword. Soviet and American commands need a sourced composition and values from the owner, and go in another change.

Out of scope: X (how many units or sections a command can have), the chain between section and company commands, `radio`, `independent`, and penalties for being out of command.

## Capabilities

### Modified Capabilities

- `battle-rules`: organisation is recovered better in command.
- `battle-play`: the dice and the log explain the bonus.

## Impact

- `src/data/battle.json`: value of the bonus. `src/domain/battle`: who is in command, recovery, and the event `recover`, with version 5 of the saved battles.
- Dialog of the dice, log and texts in both languages.
- `chain-of-command.adoc`, `organization.adoc` and `round.adoc`.
