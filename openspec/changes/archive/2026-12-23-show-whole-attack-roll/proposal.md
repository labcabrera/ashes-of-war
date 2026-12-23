## Why

The dialog of the dice showed one group at a time. It was not clear what was added to a die, nor how the attack had got there, and dice that both players agree to repeat could not be repeated.

## What Changes

- Each roll shows everything that is added to it, the total bonus and what is needed on the die. An impact shows the penetration against the armour.
- The previous steps stay in the dialog with their dice, and the ones that can come next are named.
- The way of shooting of a weapon is chosen in this dialog, with the values of its profiles, and no longer when its target is given.
- Players can add modifiers of the rulebook that the table does not show, such as smoke.
- Dice rolled at random can be rolled again, all or only some, before going on. The previous results of some dice are shown.
- An attack ends with its result in the same dialog.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `battle-play`: explanation, steps and rerolls of the dice.

## Impact

- `src/domain/battle` (`dice`, `fire`), `src/components/battle`, texts and tests. The saved format does not change.
