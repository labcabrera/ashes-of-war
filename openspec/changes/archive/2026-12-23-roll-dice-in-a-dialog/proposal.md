## Why

The dice of a battle were rolled without being seen, and only their numbers appeared in the log. Players who have real dice at the table could not use them.

## What Changes

- When an order needs dice, a dialog says what they are for and what each one needs. The player rolls them at random or enters the results of real dice.
- The results are shown as the faces of a D6, with a mark for those that pass, fail or are rolled again.
- The dice of the same step are rolled together: all the shots of a weapon, the morale of all the units, their recovery...

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `battle-play`: how the dice are rolled.

## Impact

- `src/domain/battle` (`dice`, `orders`, `fire`, `aims`), `src/components/battle`, `src/components/symbols`, texts and tests. Neither the rules nor the saved format change.
