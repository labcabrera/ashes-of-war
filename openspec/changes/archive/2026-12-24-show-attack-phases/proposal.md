# Show the phases of an attack and choose the cover

## Why

The dialog of a shot lists its rolls one after another, without saying which part of the attack each one resolves. And the cover of the target is only the one that the application measures on its table, although players may see it in another way.

## What Changes

- The rolls of an attack are under the phase that they resolve: to hit, armour and hit points for vehicles; to hit, organisation and casualties for infantry and crews; and the result.
- The phases are always in sight over the dialog: those done, the current one, the pending ones, and those that were not needed.
- The cover of the target is chosen before the first roll, among none, light, heavy and entrenched. That of the table is chosen and marked at the start, and each one shows what it adds to hit and what it saves with.
- The chosen cover counts for the whole shot: the modifier, the bonus against infantry in the open and the saves. It is kept for the rest of the weapons of the unit that shoot at the same target.
- The log says when the players have chosen another cover than that of the table.

No game value nor rule changes. The estimates before the dialog still use the cover of the table.

## Capabilities

### Modified Capabilities

- `battle-play`: phases of an attack, and cover chosen by the players.

## Impact

- `src/domain/battle` (orders, shot and version 6 of the saved battles; the earlier ones are read as they are), `src/components/battle`, texts in both languages.
