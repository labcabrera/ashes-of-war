## Why

A battle needs two people at the same screen. Someone alone can only play both sides, which makes it hard to learn the rules, to try a list or to check the balance.

## What Changes

- When a battle is prepared, one of the sides can be given to the computer, with a level: easy, normal or hard. The hard one plans ahead.
- The computer deploys, moves, acts, shoots and answers with its units on watch by itself, with the same rules, values and dice as a person.
- Its turn is seen order by order, at the speed that the player chooses. It can be paused, and followed one order at a time.
- Each one rolls their own dice: the computer those of its attacks and of its units, and the player theirs, also the checks and saves of their units when the computer shoots.
- The player can take over the side of the computer, or give it back, at any moment of the battle.
- A tool for the owner plays battles between two computers and reports who wins and what they destroy.

Left out: lists built by the computer, objectives and scenarios, both sides played by the computer on the screen, and playing online.

## Capabilities

### New Capabilities

- `battle-opponent`: what the computer decides, with what information, and how its turn is seen.

### Modified Capabilities

- `battle-play`: the preparation says who plays each side, the computer does not ask for dice, and conceding is always of the person.

## Impact

- New `src/domain/battle/opponent/`, without React, DOM or data. It only gives orders: the rules do not change.
- New `src/data/opponent.json`, with the weights of each level. They are a draft of the owner.
- A Web Worker with its hook, and changes in `BattleSetup`, `BattleGame` and `RollDialog`.
- Saved battles go from version 6 to 7, with who plays each side and the plan of the turn of the computer. Those from before are read as played by two people.
- No new dependencies, services or network: it works in a static site.
