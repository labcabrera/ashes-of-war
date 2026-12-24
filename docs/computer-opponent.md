# Computer opponent

The computer can play one side of a battle. Its code is in `src/domain/battle/opponent`: plain functions, without machine
learning, language models or services. They use the same rules as a person, so a change in the balance also changes how it plays.

## Principles

- **It never cheats.** It gives the same orders as a person, and `follows` refuses those that are not allowed. It receives a
  `BattleView`, the battle *without the state of its dice*, so it cannot know a roll to come. The type makes that mistake
  impossible.
- **The same battle gives the same decision.** It can be tested, and a battle goes on equally after reloading.
- **It never stops a battle.** Whatever fails is replaced with a simple valid order.

## One order at a time

```ts
decide(view, mind): Order
```

After each order it is asked again with the new battle, so it already knows how the last shot ended. Nothing of its thinking is
saved. The `mind` has the rules, the weights of the level and two caches, which save time and never change a decision.

It does not search a tree of moves. A side has 8 to 15 units with free positions and dice after almost every order: there are too
many possibilities. Instead, it gives a score to the options of each unit and takes the best one.

## Value of a shot

Every decision is measured in **points of cost taken from the enemy, on average**. It has two steps.

**1. Average of the dice** (`average.ts`). It goes through every result of the dice instead of rolling them, and gives the chance
of destroying the target, the share of its strength that it loses, and the organisation that it loses. It follows the hits one by
one, since each one finds the target as the previous one left it. A test compares it with 6,000 rolls of the real engine for each kind of target.

For a vehicle with a main gun it compares three ways of firing (`choicesOf`): the main gun with the free weapons, only the machine
guns, and everything with its penalty.

**2. Value** (`worth.ts`):

```text
worth = target cost × ((1 − finish) × share lost + finish × chance of destroying + organisation × points lost / 6)
```

`finish` rewards removing a unit, since a damaged tank shoots like a new one. Scarce ammunition counts a little less (`scarce`), so
it is only used when it wins something.

## Score of a place

`placeOf` (`places.ts`) values a position for a unit:

```text
score = shots now + nextShot × shots of the next turn
        − risk × threat
        − closer × distance to the nearest enemy
        + cover (if nothing threatens it) + command
        − crowding − organisation lost by dashing
        + objective × points
```

The **threat** is what matters most. It is what the three worst enemies that see the place could take from the unit, from where
they are and turned towards it. In an early prototype, advancing without counting it was worse than not moving at all.

The **points** (`opponent/objectives.ts`) are what the unit adds to the control of the objectives in its range: those of the end of the
turn, the 10 of the next command phase by the chance of still being there, and the 10 that the rival would score. A second unit makes that
chance higher, and a fourth one adds little. A share of the best objective that it could reach later is added too, so units advance.
Shots also count the points of destroying the target, and more if it is on an objective.

The place also decides the facing: guns and tanks without a turret look at their best target, and the rest at their worst threat.

### Risk

`riskOf` (`posture.ts`) changes the weight of the threat with the result so far:

```text
risk = threat weight × (1 + posture × lead × share of the battle already played)
```

`lead` goes from −1 to 1, by the difference of points. Near the end, the computer takes risks if it is losing and protects what it has if it is winning.

## Each phase

| Phase | Decision |
| --- | --- |
| Zone | The one with better cover, hills and lines of sight |
| Deployment | One unit at a time on a grid of 3": infantry, command, guns, and vehicles last, when more enemies are on the table. Each role looks for sight, cover or closeness |
| Movement | See below |
| Actions | Acting means not shooting, so an action is chosen only if it is worth more than the shots that are lost |
| Combat | Always the best shot of the whole side, and then it thinks again. That concentrates fire without planning it |
| On watch | It shoots, unless an enemy that has not moved yet is likely to be a better target |

It never concedes, adds modifiers or changes the cover of the table: those are for people with real miniatures.

### Movement

1. Units go in a fixed order: assault, command and support, by their `roles`. Who is left can be known from the log.
2. `reachOf` gives where the unit can go at each pace. Places every 3" are scored, and those around the best three every 1.5".
3. Staying is one more option. A place has to improve on it by more than `move`.
4. The movement is checked with `planMove`. If it is not allowed, the next option is tried.
5. At the end, vehicles and guns that have stayed turn if they need to.

## Levels

`src/data/opponent.json` has the weights of each level. They have the same dice, values and information, and only differ in how they decide.

| Weight | Easy | Normal | Effect |
| --- | --- | --- | --- |
| `threat` | 0.1 | 0.7 | How much it avoids enemy fire |
| `nextShot` | 0.2 | 0.6 | How much it prepares the next turn |
| `objective` | 0.6 | 1 | Cost that a point of the battle is worth |
| `finish` | 0 | 0.4 | Preference for finishing targets |
| `posture` | 0 | 0.5 | How much the result changes its risk |
| `precision` | 0.25 | 1 | 1 takes the best option. Less takes any that reaches that share of the best one |

The luck of the easy level comes from a hash of the battle, the turn and the unit, never from the dice of the battle: it neither
reads the next rolls nor changes them.

### Planner of the hard level (preliminary)

A **hard** level is on trial. It is not in the application: only `report:opponent` uses it, with a file of weights that has a `plan`.

`planOf` (`plan.ts`) compares plans for the movement of the whole side, always with averages and never with dice:

```text
value = shots now − answer × risk × best answer of each enemy + next × shots of the next turn + position × rest of the place
```

It takes up to `places` places for each unit and `answers` for each enemy, starts from four plans, and improves each one unit by unit.
The plan is kept in the `mind` and made again when a unit is lost. Two more weights change other phases: `danger` rewards stopping
the enemies that could do most harm in their next turn, and `guess` counts the enemies still to be deployed.

```json
{ "plan": { "places": 10, "answers": 8, "answer": 1, "next": 0.6, "danger": 1, "guess": 1, "position": 1 } }
```

The trial is **paused without a result**, since the scoring of battles has changed. Its plans only count the
objectives unit by unit, not the control that several units win together. It won between 48 % and 59 % of the battles
that were not drawn, in samples of 96 against the normal level, below the 60 % that was asked for. Those battles were played before
correcting the deployment (see below) and without `guess`, which has not been measured. Its slowest order took under 4 seconds.

## In the application

- It thinks in a Web Worker, so the table keeps answering.
- An order that fails or takes more than 5 seconds is replaced by `simplestOrder`: pass, end the phase or place a unit. So are those
  after 200 orders in the same turn.
- If the worker cannot start, the application says so and a person can play that side.
- Each side rolls its own dice (`rollerOf` in `players.ts`): who shoots rolls the hits, the penetration and the damage, and the
  target its checks and saves.

[Architecture](architecture.md#the-turn-of-the-computer) shows how the parts talk to each other.

## Measuring it

```bash
pnpm run report:opponent normal easy 64        # two levels
pnpm run report:opponent normal still 32       # against one that shoots but never moves
pnpm run report:opponent weights.json normal   # weights of a file, over those of the normal level
```

Each battle takes one layout of objectives, by turns, or the one of the fifth argument. A fourth argument changes the first dice: weights chosen with some dice have to be confirmed with others. It also gives the difference in
cost with its error, and the results by list and by map.

It plays equal lists on the ready-made maps, changing sides. Results of 24 December 2026, with ruleset 0.9.0 and objectives:

| Player | Against | Battles | Won / drawn / lost | Won, without draws | Points |
| --- | --- | --- | --- | --- | --- |
| Normal | Still | 16 | 16 / 0 / 0 | 100 % | 135 to 15 |
| Normal | Easy | 64 | 39 / 0 / 25 | 61 % | 95 to 63 |
| Normal without `objective` | Normal | 64 | 6 / 1 / 57 | 10 % | 26 to 114 |
| Normal with `objective` 0.5 | Normal | 64 | 21 / 0 / 43 | 33 % | 71 to 87 |
| Normal with `objective` 2 | Normal | 64 | 37 / 0 / 27 | 58 % | 90 to 81 |
| Normal with `objective` 4 | Normal | 64 | 32 / 0 / 32 | 50 % | 90 to 86 |

With 64 battles the error is of about 6 points of percentage: 1, 2 and 4 cannot be told apart. An order takes about 50 ms on average with
8 battles at once.

The tests also check that whole battles on every map only have valid orders and end, and some situations with a clear answer: finishing a
damaged tank, looking for the side of a Tiger I, or not shooting at what cannot be harmed.

## Known limits

- It does not coordinate units: a flanking movement only appears if it is good for each unit by itself.
- It looks no further than its own next shots, and assumes that enemies do not move.
- It thinks of the objectives unit by unit, and does not plan which ones to give up.
- The weights are a draft, chosen by playing it against itself and not yet against people.

## Where to change things

| To change | Look at |
| --- | --- |
| How it plays, without code | `src/data/opponent.json` |
| What makes a place good | `places.ts` |
| Which places it looks at | `movement.ts` |
| When it acts, shoots or waits | `combat.ts` |
| A step of a shot in the rules | `resolveShot` in `fire.ts` **and** `average.ts`: a test compares both |
