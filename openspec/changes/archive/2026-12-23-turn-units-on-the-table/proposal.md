## Why

Vehicles and guns, but not infantry, could only be turned with buttons, 15 degrees each time, and a unit dragged a little out of its zone did not move and gave an error.

## What Changes

- The chosen unit, infantry too, has a handle on the table that is dragged to turn it, in the deployment and in the movement phase, also after moving.
- A unit that is dragged out of its zone, or sent there, goes as far as it can in that direction.
- The last unit that has moved has an icon under it to undo its movement.
- A click on the map out of the units deselects the chosen one.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `battle-play`: turning units with the pointer, and what happens out of the zone.

## Impact

- `src/domain/battle/reach.ts`, `src/components/battle`, texts and tests. Neither the rules nor the saved format change.
