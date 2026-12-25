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
saved. The `mind` has the rules, the weights of the level and some caches, which save time and never change a decision.

It does not search a tree of moves. A side has 8 to 15 units with free positions and dice after almost every order: there are too
many possibilities. Instead, it gives a score to the options of each unit and takes the best one. The hard level also
[plans the battle](#the-plan-of-the-hard-level) for the whole side.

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

| Weight | Easy | Normal | Hard | Effect |
| --- | --- | --- | --- | --- |
| `threat` | 0.1 | 0.7 | 0.3 | How much it avoids enemy fire |
| `nextShot` | 0.2 | 0.6 | 0.3 | How much it prepares the next turn |
| `objective` | 0.6 | 1 | 5 | Cost that a point of the battle is worth |
| `finish` | 0 | 0.4 | 0.4 | Preference for finishing targets |
| `posture` | 0 | 0.5 | 0.5 | How much the result changes its risk |
| `precision` | 0.25 | 1 | 1 | 1 takes the best option. Less takes any that reaches that share of the best one |
| `plan` | – | – | yes | Plans the battle for the whole side |

The luck of the easy level comes from a hash of the battle, the turn and the unit, never from the dice of the battle: it neither
reads the next rolls nor changes them.

## The plan of the hard level

Battles are won with points, and an objective needs more units than the rival. A unit that thinks alone cannot see that two together
win what one would only tie, or that a third one is not needed. The hard level answers one question: *with these places, how many points
would each side score until the end?*

### The battle on paper

`campaignOf` (`campaign.ts`) plays the rest of the battle without dice nor shots, in about a tenth of a millisecond:

1. Each unit is a **strength** at a place. What it has lost and its organisation reduce it, and a shaken unit does not count.
2. `atlasOf` knows the turns that each kind of unit needs to go from any place to each objective, over the real terrain.
3. By turns, each side sends its units where they add most points: to win, to tie or to hold. Both sides use the same simple policy, so
   the rival answers.
4. Each turn wears units down, by what the enemies in range usually do to them.
5. It adds the points of the rules: 10, 3 and 5 for each objective.

Control is counted as a chance and not as yes or no (`worthOfLead`): the more units of difference, the surer. Later turns count less, since they
are harder to foresee.

### From points to orders

| Phase | Use of the plan |
| --- | --- |
| Zone and deployment | The points are added to the value of each zone and each place. Enemies still to be deployed are imagined in their zone |
| Movement | `planOf` (`plan.ts`) chooses the places of the whole side together |
| Combat | An enemy is worth more if the side would score more points without it (`stakesOf`) |

For the movement, each unit has up to `places` places: the best ones for shooting, those that hold each objective, and those that lead to it.
The search starts from several plans (staying, the best place of each unit, all to one objective, all except one...), improves them unit by unit, and
tries two units at once at the end.

```text
value of a plan = objective × points until the end + position × scores of the places
```

The plan is made again before every order, from the battle as it is. So it takes in what an enemy on watch has just done, and there is nothing to save.

### Its weights

| Weight | Effect |
| --- | --- |
| `places`, `hurry`, `near` | Which places are compared, and how much being nearer to an objective counts |
| `position` | Shots, cover and danger of the places, against the points |
| `stakes`, `zone` | Points in the choice of targets and of the zone |
| `shots` | How much the shots planned for this turn weaken the enemies |
| `keep`, `shaken` | Chance of recovering, and what a shaken unit counts |
| `later`, `trust` | How much later turns count, and how sure control is |
| `arrive`, `effort` | Chance of arriving where the model sends a unit, and points needed for leaving an objective |
| `wear`, `worn`, `range`, `focus` | Wear of each turn: how much, for units already damaged, from how far, and how many enemies shoot at one unit |

## In the application

- It thinks in a Web Worker, so the table keeps answering.
- An order that fails or takes too long (5 seconds, or 20 at the hard level) is replaced by `simplestOrder`: pass, end the phase or place a unit. So are those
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
points and in cost with their errors, and the results by list and by map.

It plays equal lists on the ready-made maps, changing sides. Results of 25 December 2026, with ruleset 0.9.0, first dice 120001 and the weights
of `opponent.json`. These dice were not used to choose any weight:

| Player | Against | Battles | Won / drawn / lost | Won, without draws | Difference of points | Cost destroyed / lost |
| --- | --- | --- | --- | --- | --- | --- |
| Hard | Normal | 208 | 165 / 1 / 42 | 80 % | 44 ± 5 | 18 % / 40 % |
| Hard | Easy | 64 | 53 / 0 / 11 | 83 % | 59 ± 7 | 35 % / 39 % |
| Normal | Easy | 64 | 43 / 0 / 21 | 67 % | 22 ± 6 | 45 % / 24 % |
| Hard | Still | 64 | 63 / 0 / 1 | 98 % | 113 ± 9 | 32 % / 28 % |
| Normal | Still | 64 | 64 / 0 / 0 | 100 % | 123 ± 9 | 43 % / 12 % |

With 64 battles the error is of about 6 points of percentage, and of 3 with 208. An order takes 30 to 70 ms on average with 8 battles at once. The
slowest one of the hard level took 3.9 seconds.

What was learnt with the weights of the hard level, in samples of 64 and 96 battles:

- Counting points is what makes it better: with `objective` 1.5 it won 51 % against normal, and with 5, 78 %.
- Without `shots` it won 65 % instead of 81 %: the shots of the turn and the movement have to be planned together.
- Its hardest rival was normal with `objective` 3 and `threat` 0.15, which runs to the objectives. It won 65 % against it.
- `position` 1 and 2.2 won the same, but 2.2 lost fewer units.

The tests also check that whole battles on every map only have valid orders and end, and some situations with a clear answer: finishing a
damaged tank, looking for the side of a Tiger I, or not shooting at what cannot be harmed.

## Known limits

- The easy and normal levels do not coordinate units, look no further than their next shots, and assume that enemies do not move.
- The hard level plans who goes to each objective, but not flanking movements: those only appear if they are good for each unit by itself.
- The hard level wins by points and not by destroying: it loses more units than the normal one. It leaves more units than needed on its objectives, so against a
  rival that never moves it is not better than normal.
- Its battle on paper does not know what each weapon does to each target, only their usual effect.
- The weights are a draft, chosen by playing it against itself and not yet against people.

## Where to change things

| To change | Look at |
| --- | --- |
| How it plays, without code | `src/data/opponent.json` |
| What makes a place good | `places.ts` |
| How the hard level foresees the battle | `campaign.ts` |
| How it chooses the places of a whole side | `plan.ts` |
| Which places it looks at | `movement.ts` |
| When it acts, shoots or waits | `combat.ts` |
| A step of a shot in the rules | `resolveShot` in `fire.ts` **and** `average.ts`: a test compares both |
