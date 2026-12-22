# Proposal

## Why

A simulator of battles needs a table to play on. Maps are useful before it exists: players can prepare and share the
table of a game, and the rules of terrain, cover and sight get a place where they can be seen and tried. This is the
first of two changes; the second one adds the battle itself.

## What Changes

- A new Maps section with the maps of the application and those of the user.
- Four ready-made maps: open fields, a village at a crossroads, a river crossing and a defended line. They can be
  viewed and copied, not changed.
- An editor to set the size of the table, place terrain, move, turn and resize it, draw roads and rivers, and mark the
  two deployment zones.
- Each kind of terrain has its effect on movement, cover and sight, which a user can change in a single element.
- Maps are saved in the browser, and can be exported to a file, imported and backed up, like the lists.
- On a phone the maps can be viewed and managed, but not edited.

Not included: armies on the map, turns, measuring, line of sight, objectives of missions, and images uploaded by users.

## Capabilities

### New Capabilities

- `battle-maps`: the maps where battles are played, their terrain, their editor and how they are kept.

### Modified Capabilities

None.

## Impact

- New: `src/domain/map`, `src/data/maps`, `src/data/terrain.json`, `src/components/maps`, `src/hooks/useMaps.ts` and two
  pages. `App.tsx`, `AppHeader`, `AppFooter`, both translation files, `AGENTS.md`, unit and browser tests.
- A new browser key, `aow:maps`. Saved armies, units, weapons and costs do not change. No new dependencies.
