# Design

## Context

See proposal.md for the motivation. Relevant current behaviour:

- `migrateArmiesStore` (`src/hooks/migrations/armies.ts`) is the single entry point for both browser
  storage and imported files. Versions 2 and 3 pass through `normalizeArmy`; version 1 goes through
  `migrateLegacyArmy`, which does not call it.
- Release 0.1.1 writes version 2. Version 3 exists only on `develop`, and may already hold old ids there,
  because the move from 2 to 3 copied them as they were.
- `computeBudget` (`src/hooks/useArmyList.ts`) skips units it cannot find, which is why the loss is silent.

The renames were obtained by comparing the catalogue at tag `0.1.1` with `develop`, and following each
missing id through the git history. All 16 have one direct successor:

| 0.1.1 | Current |
| --- | --- |
| `panzergrenadier-squad` | `german-panzergrenadier-squad` |
| `german-tank-01` | `german-panzer-iv-g` |
| `soviet-rifle-squad` | `soviet-union-rifle-squad` |
| `soviet-assault-squad` | `soviet-union-assault-squad` |
| `soviet-guards-rifle-squad` | `soviet-union-guards-rifle-squad` |
| `soviet-heavy-mg-team` | `soviet-union-heavy-mg-team` |
| `soviet-field-medic` | `soviet-union-field-medic` |
| `soviet-sniper` | `soviet-union-sniper` |
| `soviet-t-34-76-1940` | `soviet-union-t-34-76-1940` |
| `soviet-t-34-76-1941` | `soviet-union-t-34-76-1941` |
| `soviet-t-34-76-1942` | `soviet-union-t-34-76-1942` |
| `soviet-t-34-76-1943` | `soviet-union-t-34-76-1943` |
| `soviet-t-34-85` | `soviet-union-t-34-85` |
| `soviet-is-1` | `soviet-union-is-1` |
| `soviet-is-2` | `soviet-union-is-2` |
| `soviet-122mm-howitzer-m1938` | `soviet-union-122mm-howitzer-m1938` |

## Goals / Non-Goals

**Goals:**

- One explicit place to record a unit rename.
- Safe to apply repeatedly and to any supported version.

**Non-Goals:**

- Ids that only existed during development before 0.1.1. Some have no single successor
  (`soviet-t-34-76` was split into four variants).
- Warning the user about unknown units in the UI.
- Redirecting old `/units/<id>` links.
- Renaming weapon ids: saved armies do not store them.

## Decisions

**An explicit rename table, not a prefix rule.** A new module, `src/hooks/migrations/unit-ids.ts`, exports a
`Record<string, string>` from old to current id. Replacing `soviet-` with `soviet-union-` would be shorter,
but it misses two renames, and it would corrupt ids that already start with `soviet-union-` unless guarded.
The table is also easy to review and test.

**Resolve on every load, without raising `ARMIES_SCHEMA_VERSION`.** The stored shape does not change, only
the values. A bump to version 4 would need another migration step, and any later rename would need yet
another. Resolution is idempotent because no old id is a current id. Consequence: a version 3 store with
old ids is corrected in memory on each load and rewritten at the next save. Stores in versions 1 and 2 are
rewritten immediately, as today.

**Apply it in `normalizeArmy`, and route version 1 through it.** This covers all versions and imports with
one call. Resolving ids inside `computeBudget` and the components was rejected: every consumer would need
to know about old ids.

**Check published ids with a fixture.** The 49 unit ids of 0.1.1 are stored as a test fixture, and the test
asserts that each one resolves to a unit in `allUnits`. The rename table alone cannot detect a future rename
that nobody recorded. Reading the ids from git during the test was rejected because it depends on the tag
being available in the checkout.

## Risks / Trade-offs

- [A future unit reuses an old id, and is redirected to another unit] → A test asserts that no old id exists
  in the current catalogue.
- [Points change for some armies, because the current catalogue costs apply] → Expected: saved armies have
  always used the catalogue's current costs.
- [A user goes back to 0.1.1 after loading the new version] → Not supported today either: 0.1.1 does not
  recognise version 3 stores.
