# Tasks

## 1. Rulebook

- [x] 1.1 Rewrite the introduction, the value, the example, the casualties and the design notes of `organization.adoc` with counters; verify that no sentence describes the points that are left
- [x] 1.2 Update resilience and recovery in `unit-profile.adoc`, closing its pending note, and close the discussion of `discussions.adoc`
- [x] 1.3 Check in the other chapters that every loss says "puntos de organización perdidos" or "pierde un punto de organización", examples included
- [x] 1.4 Extend `tests/data/battle-rules.test.ts`: one die for each point lost, and nothing about points that are left; verify that it fails with the text of today

## 2. Counters

- [x] 2.1 Add the calculation of red and blue counters to `src/domain/battle`; verify with a test that goes through every state of infantry with 3 and 6 hit points
- [x] 2.2 Replace the bar of organisation of the panel, and that of hit points in infantry; verify with component tests an untouched squad, one with casualties, a vehicle and a gun with crew casualties
- [x] 2.3 Draw the counters on the table; verify that an untouched squad has nothing under it, and that squares and circles are told apart in grey
- [x] 2.4 Update the texts in both languages, the names read aloud included

## 3. Whole check

- [x] 3.1 Update `e2e/battles.spec.ts` and `AGENTS.md`
- [x] 3.2 Look at a battle with damaged units in the three themes, at 1920 by 1080 and 1400 by 900, with symbols and with photographs, and with two squads side by side
- [x] 3.3 Run lint, unit tests, build and browser tests, and open a battle saved before the change
