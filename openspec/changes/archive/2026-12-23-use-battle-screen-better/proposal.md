## Why

The name of the battle took the best place of the screen, the phase was a word among others, and the units to deploy were a list of names under other panels.

## What Changes

- The name of the battle is no longer shown over it. The way back, the turn, the phases and the button to go on share one bar.
- The phases are steps, with the current one marked.
- During the deployment the units of each side are beside the table, A on the left and B on the right, with their photographs.
- A list has the name of its player, which is also shown in its battles.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `battle-play`: phases, deployment and names of the players.
- `army-builder`: name of the player.

## Impact

- Lists are saved as version 6 and battles as version 2. Earlier data is read without changes.
- `src/domain/army`, `src/domain/battle`, `src/components/battle`, `src/components/army`, texts and tests.
