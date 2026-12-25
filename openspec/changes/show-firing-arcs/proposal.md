## Why

Weapons in the hull and towed guns only fire to their front, and players find it out when a target is refused.

## What Changes

- The table shows where the weapons of the chosen unit can fire: a ring for every direction, and an angle for those that only point to one side. Machine guns alone have dotted lines.
- A button over the table hides it. It is shown until then, and the choice is remembered.

## Capabilities

### Modified Capabilities

- `battle-play`: firing angles of the chosen unit.

## Impact

`src/domain/battle/arcs.ts`, the table of a battle and the display settings. The rules and the saved battles do not change.
