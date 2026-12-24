## 1. Rules

- [x] 1.1 Values in `battle.json`, its schema and its types
- [x] 1.2 Checks of infantry and crews: 3 points with a 1, and casualties only from 3 points lost
- [x] 1.3 Damage of vehicles: hit points and organisation of each kind, with a roll for the critical one and none for the superficial one
- [x] 1.4 Recovery with one die for every two points lost
- [x] 1.5 The same steps in `opponent/average.ts`, with its comparison test

## 2. Saved battles and screen

- [x] 2.1 Organisation of each penetration in the log, version 9, migration and test with a battle of version 8. The change `add-computer-opponent` moves its saved plan to version 10
- [x] 2.2 Texts of the log and of the roll dialog in both languages

## 3. Texts

- [x] 3.1 Rulebook: organisation, light fire, heavy fire and unit profile, with their examples, and the example of chain of command
- [x] 3.2 Wiki summary of shooting
- [x] 3.3 `docs/balance.md` and `AGENTS.md`

## 4. Checks

- [x] 4.1 Tests of the rules, and approved duels with the values of the design
- [x] 4.2 Turns that a gun with its crew lasts under fire, before and after
- [x] 4.3 Whole battles with `report:opponent`: normal against normal, and against easy
- [x] 4.4 Lint, unit tests, build and browser tests
