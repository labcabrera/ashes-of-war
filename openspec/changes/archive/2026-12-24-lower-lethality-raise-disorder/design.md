## Context

Measured with a copy of the engine outside the project. In the duels the target does nothing and does not recover, as in the approved duels of `battle.test.ts` (1500 for each case):

| Mean turns to destroy | Now | Proposed | Destroyed by the first shot, now | Proposed |
| --- | --- | --- | --- | --- |
| Panzer IV G at T-34/76, 24" | 3.3 | 4.9 | 26 % | 10 % |
| T-34/76 at Panzer IV G, 24" | 8.6 | 14.4 | 8 % | 1 % |
| Tiger I at T-34/76, 24" | 2.0 | 3.1 | 45 % | 17 % |
| T-34/85 at Tiger I, 24" | 2.9 | 5.4 | 22 % | 0 % |
| T-34/76 at the side of a Tiger I, 24" | 9.4 | 17.3 | 2 % | 0 % |
| Panther G at T-34/85, 48" | 4.9 | 8.5 | 12 % | 2 % |

Hit points and organisation that an intact squad loses in one turn of fire at 24 inches (3000 for each case):

| | Open, now | Proposed | Wood, now | Proposed | Ruin, now | Proposed |
| --- | --- | --- | --- | --- | --- | --- |
| MG 42 team at rifles | 1.76 / 4.94 | 0.76 / 5.18 | 0.12 / 1.49 | 0.02 / 1.76 | 0.05 / 1.39 | 0.01 / 1.64 |
| Grenadiers at rifles | 2.42 / 5.39 | 1.15 / 5.56 | 0.15 / 1.85 | 0.04 / 2.24 | 0.06 / 1.63 | 0.01 / 1.97 |
| Rifles at grenadiers | 1.24 / 3.71 | 0.50 / 4.24 | 0.10 / 0.99 | 0.01 / 1.27 | 0.04 / 0.74 | 0.00 / 0.94 |

Whole battles between two computers of the normal level, 32 for each column:

| | Now | Proposed | Proposed, other dice |
| --- | --- | --- | --- |
| Cost lost by each side | 39 % | 29 % | 25 % |
| Infantry destroyed | 39 % | 15 % | 13 % |
| Infantry that fled | 1 % | 6 % | 5 % |
| Vehicles destroyed | 39 % | 33 % | 26 % |
| Mean organisation lost after recovering | 0.5 | 1.0 | 1.0 |

The two samples of the same rules differ by 7 points in vehicles: smaller differences mean nothing. With the proposal, the normal level won 22 of 32 battles against the easy one.

Measured again once implemented, with `report:opponent` and 32 battles for each case: normal against normal, each side loses 28 % (38 % before). The normal level won 21 of 32 against the easy one, and 23 of 32 with other dice (20 of 32 before).

## Goals / Non-Goals

**Goals:** fewer units destroyed, and more turns with less fire because of lost organisation.

**Non-Goals:** changing to-hit, cover, penetration, morale, costs, or the weights of the computer.

## Decisions

- **Recovery changes too.** With one die for each point, the added organisation is mostly recovered before it matters.
- **A critical hit rolls hit points.** D6 + 3 still destroys most medium tanks that were damaged, and an intact one of 7 hit points with a 4 or more. A Tiger I, with 11, always survives the first.
- **Casualties only with a 1 on a unit that is already disorganised.** Pinning comes first and casualties later. The limit is looked at check by check, so one heavy burst can still cause them.
- **The stronger variant is left out.** It lowered the cost lost to 21 %, but a Panzer IV destroyed a T-34/76 in three turns of fire only 25 % of the times. It is a change of numbers if it is wanted later.
- **Every number goes in `battle.json`:** the organisation of a natural 1, the points lost from which it is a casualty, the points for each recovery die, and the hit points and organisation of each kind of damage.
- **Reorganise does not change.** It rolls again the dice failed in the command phase, which are now fewer.
- **Version 9.** Each penetration saves the organisation it takes. In events without it the log says 1, as until now, and `destroys` is kept to read the critical hits of before. If the plan of the hard level is ever saved, it will need a later version.

## Risks

- Heavy tanks are much harder to destroy from the front. T-34/76 against a Panzer IV G or the side of a Tiger I exceeds the turns of a battle: it needs several guns, or objectives.
- Fewer units destroyed means fewer points for destruction, and objectives weigh more in the result.
- Crews of guns follow the same checks as infantry and will also last longer. Measured in task 4.2, as mean turns that a PaK 40 lasts under the fire of one unit at 24 inches, with its recovery
  in the command phase and without morale (1500 for each case, stopped at 60 turns):

  | | Open, before | Now | Wood, before | Now |
  | --- | --- | --- | --- | --- |
  | Rifle squad | 3.8 | 5.5 | 25 | 42 or more |
  | MG 42 team | 5.2 | 7.6 | 22 | 32 or more |
  | T-34/76, armour-piercing | 2.3 | 3.7 | 6.0 | 10.2 |
  | T-34/76, high explosive | 18 | 45 or more | 55 or more | 60 or more |

  High explosive was already the worst ammunition against a gun, and now it almost never puts one out of action.
- Armour-piercing ammunition no longer destroys a gun with a critical hit, since it uses the damage of vehicles.
