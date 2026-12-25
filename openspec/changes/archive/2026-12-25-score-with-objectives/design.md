## Context

`resultOf` compares the cost destroyed, with a draw below 10 % of the larger force. `startTurn` changes the side, starts the command phase and checks morale and recovery at once. `next` in the combat phase ends the turn. The rulebook already has a draft of a mission of objectives in `missions.adoc`.

The computer measures everything in points of cost, and knows nothing about places that matter by themselves.

## Goals / Non-Goals

**Goals:** a first way of scoring that can be tried and adjusted without code; that anyone can see who controls what, and why the points change.

**Non-Goals:** asymmetric missions, an editor of objectives, or a final balance of the points.

## Decisions

### 1. Who controls an objective

Each unit on the table with its centre within 6 inches of the objective counts as one, whatever its type or cost. Shaken units do not count; those that have lost all their organisation do, as the owner only left out the shaken ones. More units than the rival control it. With the same number, or none, nobody does.

It is calculated from the positions (`controlOf`), not saved: it changes at once when units move, are destroyed or flee. Distances are between centres, as in command. Terrain does not matter, so an objective may be in a river or a building.

### 2. When points are scored

Only the side whose turn it is scores, and for each objective separately:

| Moment | Condition | Points |
| --- | --- | --- |
| Start of its command phase, before morale and recovery | It controls it | 10 |
| End of its turn, after combat | It controls it | 3 |
| End of its turn, after combat | The rival controlled it when the turn started, and no longer does | 5 |

The last two add up: taking an objective from the rival gives 8, and leaving it without an owner gives 5. The 10 points are for holding it through the turn of the rival, so they are worth more than arriving.

Before morale means that a unit that will be shaken in that same phase still counts for the 10 points.

Who controlled each objective at the start of the turn has to be saved (`held`), since it cannot be known later. Both sides have six command phases and six ends of turn, so the order of play gives neither more occasions to score.

*Alternative:* giving the 5 points only for having a unit within the range of an objective of the rival. It would pay for approaching without changing anything, with units that do not even dispute it.

### 3. Destroyed units, turns and who wins

Destroying a unit gives the rival points at that moment, whoever's turn it is. One that flees counts as destroyed, as in the rest of the rules. The limits are a draft of this change, to be reviewed by the owner:

| Cost | Points | Examples |
| --- | --- | --- |
| Up to 20 | 1 | Infantry, light vehicles and guns |
| 21 to 40 | 2 | T-34, Panzer IV, Sherman, PaK 40 |
| 41 or more | 3 | Tiger I, Panther, IS-2 |

The number of turns is chosen in the preparation, 6 by default, and is saved with the battle.

After the last turn, more points win, and the same points are a draw. The cost destroyed is shown, but decides nothing.

A side without units does not end the battle. Its turns are passed over, and the other one plays its own until the last one, to score what it can. If neither side has units, it ends at once. Conceding does not change.

### 4. Layouts

`src/data/objectives.json` has the layouts. Their positions are relative, so that they work on every map, also on those of the players:

- `along`: share of half the table, along the front.
- `across`: share of the distance from the middle line to a zone. The middle line is halfway between the facing edges of both zones, not the middle of the table: in `defended-line` they are 5 inches apart.

| Layout | Objectives | Along, across |
| --- | --- | --- |
| Centre | 1 | (0, 0) |
| Line, by default | 3 | (−0.6, 0), (0, 0), (0.6, 0) |
| Diagonal | 3 | (−0.6, −⅔), (0, 0), (0.6, ⅔) |
| Four sectors | 4 | (±0.45, ±⅔) |

Every layout is the same after turning it half a turn, which is what makes it fair, and stays valid when the winner of the initiative exchanges the zones. A test checks it. On the usual tables, ⅔ leaves an objective 4 inches from a zone: each side can hold its own from the deployment, and has to go for the others. In the other layouts nobody starts with an advantage.

If the zones of a map touch or overlap, everything goes on the middle line. Positions are kept inside the table.

The battle keeps a copy of the final positions, as it does with the map: changing a layout later does not affect a battle that has started. The map itself does not change its format.

### 5. On the table

Each objective is a disc with a flag and its letter, under the units and over the terrain, unlike any NATO symbol. Who controls it is seen in the colour of the side, its pattern and its name when pointing at it; nobody, in a neutral colour with an empty flag. The range is drawn with circles as those of command, thicker and with a different stroke. Its button is beside that of command, and is remembered in `aow:display-settings`. It is on at first, since it is needed to understand the control.

`BattleBar` shows the points of both sides. Opening them gives, by turn, what each objective has given, and who controls each one now. It is also announced to screen readers.

Each scoring is one event, `score`, with the side, the moment, and the objectives with their points. Destroyed units give another one. The points of a side are the sum of its events, so nothing can disagree.

### 6. The computer

The value of a place gets one more term: what changes in the control of the objectives if the unit ends there, in points of the battle multiplied by a new weight, `objective`, which turns them into cost. It counts the points of the end of the turn and, with less certainty, the 10 of its next command phase. Units already there count, so leaving an objective that would be lost has its price, and a third unit where two are enough gains nothing.

The deployment prefers places near the objectives. The posture compares points, instead of cost, when there are objectives. Its weights are drafts, tried with `report:opponent`, which gets the layout as an option. The planner of the hard level is not changed here: its trial goes on when these rules are approved.

### 7. Saved battles

Version 8 adds `objectives` (their positions), `held` and `turns`, all optional. Battles of versions 1 to 7 have none and end as before. The open change `add-computer-opponent` planned version 8 for the plan of the hard level: it will be the 9.

## Risks / Trade-offs

- **The side that arrives first wins too much.** With three objectives, holding them all gives 39 points each round. `report:opponent` will say how often the side ahead halfway loses. The points are in `battle.json`.
- **Many cheap units control better than a few expensive ones**, since each one counts as one. It is what the rule asks for. It favours infantry, but may be too much: to be looked at after trying it.
- **Two open changes modify the same requirement**, "The battle ends with a result". This one starts from the text of the other and both have to be archived with the same one.
- **The computer may crowd** on an objective. The control does not improve with units that are not needed, and the weight for crowding is still there.
