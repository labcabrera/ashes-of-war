# Tasks

## 1. Rename table

- [x] 1.1 Create `src/hooks/migrations/unit-ids.ts` with the 16 renames listed in design.md and a function that returns the current id, or the same id when it is not in the table; verify with `npm run build`
- [x] 1.2 Add a fixture with the 49 unit ids of tag `0.1.1` and `tests/hooks/unit-ids.test.ts`, checking that every published id resolves to a unit in `allUnits`, that no old id exists in the current catalogue, and that unknown ids are returned unchanged; verify the test passes, and that it fails when one rename is temporarily removed

## 2. Army migration

- [x] 2.1 Resolve the `unitId` of unit nodes in `normalizeArmy` and pass version 1 armies through it; verify in `tests/hooks/armies.migration.test.ts` that versions 1, 2 and 3 return current ids and keep quantity, custom label and parent
- [x] 2.2 Add a test that an army containing an unknown unit id is loaded with that unit unchanged; verify it passes
- [x] 2.3 Add a `useArmyList` test that loads a version 2 store with renamed units and checks the points and resource totals from `computeBudget`; verify it passes
- [x] 2.4 Add a `useArmyList` test that imports a 0.1.1 export file containing `panzergrenadier-squad` and checks the resulting unit id and quantity; verify it passes
- [x] 2.5 Update the unit id note in `AGENTS.md` to say that a rename needs an entry in `unit-ids.ts`; verify the path it names exists

## 3. Integration check

- [x] 3.1 Run `npm run lint`, `npm run test:run` and `npm run build`; verify all three succeed
- [x] 3.2 In the running app, load a version 2 army with Soviet units into `aow:armies`; verify the units show their catalogue data, the budget includes them, and the stored data is rewritten with current ids
