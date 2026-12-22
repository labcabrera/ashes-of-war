# Tasks

## 1. Vehicles and towed weapons

- [x] 1.1 Apply the table of design.md, section 3, to the vehicles, with their source, notes and review date; verify that `pnpm run report:balance HEAD` shows the armour and cost of the table and nothing else
- [x] 1.2 Apply the other corrections of that section: years of the Panzer II and StuG III, open top of the Sd.Kfz. 222 and notes; verify the validation test passes
- [x] 1.3 Correct the seven towed weapons; verify no game value of theirs changes in the snapshot
- [x] 1.4 Replace the 13 sources that return 404 with those in the report, find one for the F-32 and the KwK 38(t), and fix the wwiidaybyday.com link of `german-companies.adoc`; verify every `sourceUrl` in `src/data` answers
- [x] 1.5 Raise the ruleset version to 0.3.0; verify with a test that a list made with 0.2.0 shows the notice and keeps its units
- [x] 1.6 Review the snapshot differences and accept them; verify lint, tests, build and browser tests pass
- [x] 1.7 State in `AGENTS.md` that WikiTanks prevails and how plates are chosen; verify it agrees with the spec

## 2. Hand-written values

- [x] 2.1 Write `values.md` with a proposal for the 24 new weapons, the 40 new units and the corrected infantry, naming the entry each one copies; verify no value the ruleset does not calculate is missing
- [x] 2.2 Present it to the project owner and record the answers; verify every row is accepted or replaced before starting groups 3 to 6

## 3. Secondary weapons and infantry

- [x] 3.1 Add the DT, DP and M2HB with sources and texts in both languages; verify validation passes
- [x] 3.2 Add the secondary machine guns that WikiTanks gives to each existing vehicle; verify no cost changes
- [x] 3.3 Find a source for the composition of the Pionier and Sturmpionier squads and the German sniper, or ask the owner; verify each has a link
- [x] 3.4 Extend the MP 40 entry to the MP 38, with a source for its first year; verify no unit from 1939 carries a later weapon
- [x] 3.5 Add historical data to the 19 infantry entries and correct weapons and years as in design.md, section 4; verify the differences match that table
- [x] 3.6 Require historical data and weapons in infantry, and weapons no later than the unit; verify tests reject each case of the spec

## 4. German additions

- [x] 4.1 Add the six new German weapons, with a penetration table where a reliable source exists; verify each cites its source
- [x] 4.2 Add the eight tanks, tank destroyers and assault guns; verify their facts against the WikiTanks page and their profiles in the browser
- [x] 4.3 Add the Sd.Kfz. 10/4, FlaK 38, PaK 36, PaK 38 and the 8 cm mortar team, and exclude the 5 cm mortar from the 8 cm slot; verify the slots snapshot shows only the expected changes
- [x] 4.4 Write their texts in both languages; verify none falls back to the other language

## 5. Soviet additions

- [x] 5.1 Add the eight remaining Soviet weapons (20-K, ZiS-5, TNSh, A-19S, M-13, 61-K, PTRD-41 and 82 mm mortar); verify each cites its source
- [x] 5.2 Add the eight tanks and self-propelled guns; verify their facts against the WikiTanks page and that filtering tanks of 1941 lists those of the spec
- [x] 5.3 Add the BA-10, BA-64, BM-13, 61-K, anti-tank rifle team and 82 mm mortar team, with their roles; verify the slots snapshot
- [x] 5.4 Write their texts in both languages; verify none falls back to the other language

## 6. American additions

- [x] 6.1 Add the seven remaining American weapons (Garand, BAR, bazooka, 3-inch M7, 90 mm M3, 105 mm M2A1 and 57 mm M1); verify each cites its source
- [x] 6.2 Add the M4A3(76), M5A1, M10, M18, M36, M7, M8 and M3 half-track; verify their facts against the WikiTanks page
- [x] 6.3 Add the two squads, the bazooka team, the 57 mm M1 and the 105 mm M101; verify the types listed in the spec appear when filtering by the United States
- [x] 6.4 Write their texts in both languages; verify none falls back to the other language

## 7. Final check

- [x] 7.1 Review both snapshots and `pnpm run report:balance` against the revision before the change with the owner; verify every changed cost is explained by this change
- [x] 7.2 Run lint, tests, build and browser tests; verify all pass and that lists in `e2e/saved` open with every unit
