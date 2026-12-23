## Why

A unit shot one weapon at a time, chosen in a list of the side panel with its ammunition. It was not easy to see which weapons a unit had, nor which ones were still without a target.

## What Changes

- Choosing a unit in the combat phase opens a dialog over the table with its weapons. Those without a target are grey.
- The player chooses a weapon and then its target, on the table or in the list, and shoots with every weapon that has one.
- The enemies that the chosen weapon can shoot at are marked on the table.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `battle-play`: how the shots of a unit are chosen.

## Impact

- `src/domain/battle/aims.ts` (new), `src/components/battle`, texts and tests. Neither the rules nor the saved format change.
