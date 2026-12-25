## Why

Players can only guess what a unit sees, what it will see from a new place, and which enemies have cover against it.

## What Changes

- The table shows what the chosen unit sees, also while it is turned. While it is dragged, or has a path traced, it is what it would see from where it would end: green where a target would be in the open, and orange with stripes where it would have cover.
- The enemies in sight are highlighted with the same colours.
- A button over the table hides both. It is shown until then, and the choice is remembered.

## Capabilities

### Modified Capabilities

- `battle-play`: what the chosen unit sees, and the enemies in sight.

## Impact

`src/domain/battle/sight.ts`, the table of a battle and the display settings. The rules and the saved battles do not change.
