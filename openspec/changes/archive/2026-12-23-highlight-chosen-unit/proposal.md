## Why

A circle around the chosen unit was easy to confuse with the marks of the targets, and with symbols alone it is hard to know which vehicle is each unit.

## What Changes

- The other units of the table are dimmed, except the targets of the chosen one and those that the chosen weapon can shoot at. The circle is removed.
- A button over the table changes between symbols and photographs of the units. The choice is remembered.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `battle-play`: how the chosen unit is shown, and the view with photographs.
- `visual-style`: the table of a battle can show photographs instead of symbols.

## Impact

- `src/components/battle`, `src/hooks/useDisplaySettings.tsx`, texts and tests. Saved battles do not change.
