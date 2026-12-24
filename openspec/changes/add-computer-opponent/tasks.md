Each group leaves the application working. The computer can be chosen on the screen from group 6.

## 1. Value of a shot

- [x] 1.1 `worthOf`: average cost that a shot takes from vehicles, infantry and crews
- [x] 1.2 Test that compares it with the mean of many rolls of the engine, for each kind of target

## 2. Decisions

- [x] 2.1 View of a battle without dice, `decide`, and the simplest valid order for each phase
- [x] 2.2 `src/data/opponent.json` with its schema, with the easy and normal levels
- [x] 2.3 Combat and reactions
- [x] 2.4 Threat, candidates and score of the movement, with the turns of those that stay
- [x] 2.5 Actions compared with the shot that is lost
- [x] 2.6 Zone and deployment
- [x] 2.7 Posture and roles

## 3. Checks of the decisions

- [x] 3.1 Battles between computers on every ready-made map: always valid orders, and an end
- [x] 3.2 Scenes of the specification, and the same decision with other dice
- [x] 3.3 `pnpm run report:opponent`, and first weights
- [ ] 3.4 Weights reviewed by the owner

## 4. Hard level

- [ ] 4.1 Trial: plans, `imagine` and quick answer of the enemy, against the normal level in 200 battles or more. Review with the owner if it does not win 60 % in time. *Paused: the preliminary planner is in `plan.ts`, without a result, and has to be adapted to the objectives of `score-with-objectives`*
- [ ] 4.2 Following the plan, saved in version 10, and making another one when it fails
- [ ] 4.3 Deployment with plans
- [ ] 4.4 Scenes of the specification, and the same plan for the same battle

## 5. Saved battles and dice

- [x] 5.1 Who plays each side, version 7, reading of 1 to 6, and test
- [x] 5.2 The side in the order to concede
- [x] 5.3 `rollerOf`: whose each die is, with a test for every kind of roll

## 6. Screen

- [x] 6.1 Worker and hook: a question at a time, old answers ignored, time limit and errors
- [x] 6.2 Choice of who plays each side in the preparation
- [x] 6.3 Turn of the computer: thinking, marked unit, speed, pause, next order and announcements
- [x] 6.4 Dialog with the dice of each side: those of the computer by themselves, and a stop for those of the player
- [x] 6.5 Answers of the player on watch
- [x] 6.6 Automatic deployment of only the units of the player
- [x] 6.7 Taking over a side and giving it back
- [x] 6.8 Texts in both languages

## 7. End

- [x] 7.1 Browser tests: a whole battle against the computer, rolling the saves of the player, reloading in its turn, pause, and with the keyboard
- [x] 7.2 `AGENTS.md`, and a page of the wiki about playing against the computer
- [x] 7.3 Lint, unit tests, build and browser tests
