## Context

What the engine already gives:

- `follows(battle, order, rules)` is the only way to change a battle, and refuses what is not allowed. A computer that only gives orders cannot break the rules.
- `planShot`, `impactFor`, `saveFor`, `reachOf`, `planMove` and `coverOf` answer what a person would look at, without changing anything.
- Nothing is hidden in a battle, so both sides see the same.
- Battles are won with points, for controlling objectives and destroying units (`score-with-objectives`). Those saved before are won by the cost destroyed.

What makes it hard:

- A side has 8 to 15 units with free positions in inches, and each one moves, acts and shoots. The orders of a turn cannot be listed, and the dice open many results for each one.
- The coefficients are a draft and change often. What the computer knows has to come from the rules, not from having learnt them.

### Prototype

A throwaway prototype of the algorithm below, without plan, roles or own deployment, played battles with equal lists of 8 units on the four ready-made maps,
changing sides:

| Computer | Against | Battles | Won / drawn / lost | Destroyed / lost |
| --- | --- | --- | --- | --- |
| Moves counting the threat | One that only shoots from its place | 32 | 21 / 5 / 6 | 68 % / 40 % |
| Moves counting the threat | Moves without counting it | 15 | 8 / 4 / 3 | 74 % / 53 % |
| Moves without counting the threat | One that only shoots from its place | 12 | 3 / 1 / 8 | 48 % / 75 % |

The last two rows have few battles and only show a tendency. **Counting the threat is what matters**: advancing without it is worse than not moving.

Times on a desktop computer, with one process for each core in use: `reachOf` 36 ms on average (up to 200), the score of a place 1.8 ms, and the whole movement of a unit 190 ms (up to 600).
Choosing a shot takes 2 ms. With 10 units, a movement phase needs about 2 seconds of calculation, and more on slower computers.

## Goals / Non-Goals

**Goals**

- An opponent that plays with sense, never cheats and never stops the battle.
- The same decision for the same battle, so that it can be tested and goes on after reloading.
- Weights that the owner can change without touching the code.

**Non-Goals**

- Playing as well as an expert. Looking further than the answer of the enemy and its own next turn.

## Decisions

### 1. A function from a battle to an order

`decide(view, rules, level, plan?): { order, plan? }` gives **one** order, and the application follows it as those of a person. Then it is asked again with the new battle. So each decision already
knows the results of the dice, saving needs nothing new and a battle can be left in the middle of a turn.

`view` is the battle **without the state of the dice**. With it, trying an order with `follows` would show the future rolls. Taking it out of the type makes that mistake impossible: it
values with averages (`planShot`) and checks movements with `planMove`, which roll nothing.

### 2. Scores for each unit, instead of a search

| Option | Why |
| --- | --- |
| **Scores of candidates, one unit at a time (chosen)** | Fast, explained by its parts, follows any change of the rules, and already proven in the prototype |
| Fixed rules or behaviour trees | Easy to start, but they grow with each kind of unit, and values are already in the rules |
| Minimax or Monte Carlo tree search over every order | Too many orders and dice for each turn at 190 ms for each unit. The hard level looks ahead in a small model of the battle (decision 7) |
| Machine learning | Needs training again with each change of the balance, and a model to download |
| A language model | Needs a service, which the project does not allow, and is slow and hard to test |

### 3. The value of a shot

`worthOf(view, shooter, weapon, profile, target)` is the average cost that a shot takes from the enemy, calculated by going through the faces of the dice, not by rolling:

- **Vehicles:** chance to hit, margin, penetration for each die, damage and hit points, with the chance of destroying them.
- **Infantry and crews:** failed checks, casualties with their saves and organisation. Losing organisation is worth a part of the cost, set in the weights.
- **Bonus** for finishing a target, since what is left alive goes on shooting.

It has to agree with the engine: a test compares it with the mean of many rolls of `follows`. This is the piece on which the rest depends.

### 4. Plan of the turn

For the easy and normal levels it is calculated from the battle each time, so nothing has to be saved:

- **Posture.** Attack when it is losing or even, and hold when it is winning by more than the margin of a draw. The nearer the end, the more it counts. It changes the weights of coming closer and of the threat.
- **Role** of each unit, from its movement, weapons and type: support that shoots from its place (guns, machine guns), assault (tanks and infantry with close weapons) and command, which stays behind with its friends in range.

### 5. Each phase

- **Zone:** it values both zones by the cover and the hills that they have, and their lines of sight.
- **Deployment:** one unit at a time, among a grid of places of its zone. Guns and support go to cover with open sight, command behind, and vehicles where guns already placed do not see them.
- **Movement:** candidates are its own place and those of `reachOf` in a grid of 3 inches, for each pace, refined around the best ones. Each one adds:

  `shot now + a × shot of the next turn from there − b × threat + c × coming closer + d × command and cover − e × crowding`

  The **threat** is what the three enemies that would hurt it most could do from where they are, turned towards it. Then it moves to the best one, or stays if nothing improves enough. Units go
  in a fixed order, assault first and support last, so that who is left to move is known from the battle alone, also after reloading. Those that stay turn towards the worst threat.
- **Actions:** acting means not shooting, so each action is compared with the shot that is lost: reorganise by what it recovers, watch by the shots at the likely ways of the enemy, aim by the improvement of the next turn, and dig in by the threat that it avoids.
- **Combat:** it always takes the best shot of the whole side, and thinks again after each one. That gives concentrated fire without planning it, and does not waste shots on what is already destroyed. Scarce ammunition has to win something over the usual one.
- **Reaction:** it shoots if the shot is worth more than keeping the watch for a better target that has not moved yet.

It never concedes, never adds modifiers and never chooses another cover: those are for people with a real table.

### 6. Levels without cheating

Every level has the same dice, values and information. They differ in the weights of `src/data/opponent.json` and in how far they look: the easy one hardly counts the threat, does not use the plan of the turn, and chooses at random among the best options within a margin; the normal one is the algorithm above; the hard one also looks ahead. The random part comes from the id of the battle, the turn and the unit, never from
the dice of the battle: so it neither changes the next rolls nor reads them. Bonuses to the dice were discarded: they would teach wrong rules.

### 7. The hard level plans the battle

Battles are won with points, and nearly all of them come from the objectives: in eight battles between normal levels each side scored
between 68 and 149 points, and at most 6 of them were for destroying units. An objective is worth up to 18 points a turn (10 at the start of the next turn, 3 at the end of this
one and 5 for taking it), and a destroyed unit 1 to 3. The normal level counts in cost destroyed, and unit by unit. The hard one counts in **points of
the battle, for the whole side and until the last turn**.

**The battle on paper** (`campaign.ts`). A small model of what is left of the battle, without dice, where each unit is a place, a strength and the turns that it
needs to reach each objective over the real terrain. From the places of a plan it scores the turn, and then both sides go on by turns until the end:
each unit goes where it adds the most to the control of the objectives, shots wear down who holds them, and the points are those of the rules. The rival
is played with the same policy, so a plan is judged by how it stands the best answer that the model knows.

**The plan** (`plan.ts`), in the movement phase:

1. For each unit, a few places: the best ones for its shots and its safety, the best ones of each objective that it can reach or approach, and staying.
2. The value of a plan is `points × objective + tactical value of each place`. The points are those of the battle on paper, and the rest are the scores of the normal level without its objectives.
3. From several first plans (staying, each one by itself, and all to some of the objectives), units are changed one by one while the plan improves. The best plan is also tried with changes of two units at once.

**The rest of the turn** uses the same model: a target is also worth the points that the rival would lose without it, so what holds an objective is shot at
first. The deployment looks at each place with the turns that it takes to reach the objectives.

**It is made again before each order**, with what is left to move. The plan that was being followed is one of the first ones, or is found again because the units that have
already moved cannot change. So a decision depends only on the battle: it reacts to what a shot on watch changes, and nothing new has to be saved. Saving the plan was discarded, since it needed another version of the saved battles.

The work is limited by the **number of places and of changes, not by the clock**, so that the decision is the same on any computer.

| Discarded | Why |
| --- | --- |
| Looking ahead two turns by shots only (first trial) | It won 48 to 59 % with the old scoring, and it does not see the control that several units win together |
| Playing whole turns with the real rules for each plan | A turn takes about 0.7 seconds with the normal level, and hundreds of plans are compared |

It has to beat the normal level in at least 60 % of 200 battles or more, with dice that were not used to choose its weights. It is also tried against the other players of
the tournament, so that it does not only learn to beat one of them.

### 8. In a Web Worker

With the final code an order takes 14 ms on average and 0.5 seconds the slowest one, on a desktop computer with nothing else running; with 16 battles at once, up to 5.4. The slowest ones look at several units that
stay before finding one that moves. The time limit has to allow for that on slower computers.

190 ms for each unit, up to 600, would freeze the table. The worker receives the rules once and then a view for each question, so the catalogue is not bundled twice. An answer for a battle that has changed is ignored.

It never stops the battle: an order that is refused, an error or taking too long (5 seconds, or 20 at the hard level, whose first movement looks at the places of the whole side) are answered with the simplest valid order (pass, end the phase, or place the unit automatically). There is a limit of orders for each turn. If the worker cannot start, the application says so and offers to take over the side.

### 9. How its turn is seen

Each order is shown for a moment: the unit is marked, moves to its place, and the log says what it did. Speeds are slow, normal and fast, kept with the display settings. Pause and next order are always at hand. With reduced motion there are no animations.
When a unit of the player on watch can shoot, the computer waits for the answer.

### 10. Each one rolls their own dice

| Roll | Who rolls |
| --- | --- |
| To hit, sixes again, reliability, penetration, damage and hit points lost | Who shoots |
| Suppression, saves and resilience | The side of the target |
| Morale and recovery | The side of the unit |
| Initiative | One die each |

The engine already asks for dice in groups with `followsWith`, so an attack can stop in the middle and go on. `rollerOf(battle, order, kind, die)` says whose each die is. It cannot be read from `die.unit`: in penetration and damage that is the target, but the shooter rolls them.

- **The computer shoots:** its dice roll by themselves in the usual dialog, which stops at each group of the player, who rolls it at random or enters it. The dialog cannot be closed. A shot that asks nothing of the player goes on by itself.
- **The player shoots:** the computer rolls the checks and saves of its units in the same dialog, without a press.
- The player cannot enter, change nor roll again the dice of the computer.

This stops the turn of the computer in most hits, whatever the speed. It is what the owner wants: it is how it is played on a table, and with real dice. Between two people nothing changes.

An attack is saved when it ends, as now. After reloading in the middle, the computer decides the same shot with the same dice, and the player is asked again.

### 11. What is saved

`Force` gets `computer?: { level, isAway? }`. The version goes to 7, and versions 1 to 6 are read without changes. `isAway` says that a person has taken over the side, so that it can be given back with its level. The hard level
needs nothing else, since its plan is made from the battle.

`concede` ends the battle for the side that has to decide. During the turn of the computer that would make it concede, so the order gets the side.

`placeAll` places the rest of both sides. Against the computer the screen places those of the player one by one, and the computer places its own between them.

### 12. How to know that it plays well

- **Always valid:** many battles between computers, on every ready-made map, end without refused orders. It runs with the tests.
- **Situations:** small scenes with a clear answer, such as not crossing in front of an 88, looking for the side of a Tiger, finishing a damaged tank or not shooting rifles at armour.
- **Tournament:** `pnpm run report:opponent`, by hand. Hard has to beat normal, normal has to beat easy, and all of them the one that only shoots. It also helps to see the balance between lists.

First results, with four lists against themselves on the four maps:

| Player | Against | Battles | Won / drawn / lost | Of those not drawn |
| --- | --- | --- | --- | --- |
| Normal | Still | 32 | 23 / 6 / 3 | 88 % |
| Normal | Easy | 96 | 55 / 12 / 29 | 65 % |
| Easy | Still | 48 | 24 / 5 / 19 | 56 %, which is not enough to tell them apart |

## Risks / Trade-offs

- **The battle on paper is only a model** → the places that it compares come from the real rules, and the tournament decides what stays in it.
- **Greedy units do not coordinate a flank** → the order of the units and the score of the side armour help; only the hard level plans one.
- **The hard level can be too slow or not better** → it is tried before building its screen, and the other two do not depend on it.
- **Many stops for dice in the turn of the computer** → rolls at random need one press, and the groups of the player are only those of their units.
- **The rules change** → every value comes from the rules, and the tournament shows what has changed.
- **The weights are values of the game** → the first ones come from the tournament and the owner reviews them.
