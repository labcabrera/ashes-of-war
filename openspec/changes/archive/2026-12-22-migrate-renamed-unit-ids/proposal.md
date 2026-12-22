# Proposal

## Why

Saved armies reference catalogue units by id. Since release 0.1.1, 16 of its 49 unit ids have been renamed
on `develop` (for example `soviet-is-2` is now `soviet-union-is-2`). When the next version is deployed,
those units will stop counting towards the budget and lose their catalogue data, without any warning. This
must be fixed before that release.

## What Changes

- Unit ids renamed since 0.1.1 are translated to their current id when armies are loaded from browser
  storage and when an exported army file is imported.
- Units whose id is unknown are kept in the army unchanged, as today, instead of being dropped.
- A test fails if a unit id published in 0.1.1 can no longer be resolved, so later renames cannot
  reintroduce the problem.

## Capabilities

### New Capabilities

- `saved-armies`: how armies stored in the browser or exported to a file stay usable as the unit catalogue
  changes between versions.

### Modified Capabilities

None.

## Impact

- `src/hooks/migrations/`: rename table and its use when normalising armies.
- `tests/hooks/`: migration, budget and published-id tests.
- `AGENTS.md`: how to rename a unit id safely.
- No change to the stored format, the catalogue, the UI or dependencies.
