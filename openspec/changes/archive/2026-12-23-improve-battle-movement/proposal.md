## Why

Moving a unit takes several presses and a button, and players cannot see beforehand where it can really go: the zone only follows straight lines. To check the rules of a
unit they have to leave the table.

## What Changes

- Choosing a unit in the movement phase shows the zone where it can go at the chosen speed, going round what stops it.
- The unit is dragged to its new place. The application finds the way.
- Choosing any unit shows its game profile beside the table: values, movement, armour, weapons and special rules.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `battle-play`: units are moved by dragging them inside a zone, and the profile of the chosen unit is shown.

## Impact

- `src/domain/battle/reach.ts` (new), `src/components/battle`, texts and tests. The rules of movement and the saved format do not change.
