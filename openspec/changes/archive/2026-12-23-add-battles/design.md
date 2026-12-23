# Design

## Context

See proposal.md. The owner approved the rules on 23 December 2026, with simulations of the values; `docs/reports/reglas-batalla-borrador.md` has them, but
git ignores it, so everything needed is in the specs. The maps give the terrain at a point. The lists store unit ids and quantities.

## Goals / Non-Goals

**Goals:**

- The rules can be tested and corrected without the screen, and a battle can be repeated from its dice.
- The values are easy to adjust after the first real games.

**Non-Goals:**

- Exact shapes of the models, height, and an opponent played by the computer.
- Balancing units. The Garand and the equal resilience of every unit stay as they are, for the owner to review.

## Decisions

**The battle is a pure reducer.** `src/domain/battle` takes a state and an order (`move`, `shoot`, `act`, `endPhase`...) and returns the next state and its events. An
order against the rules returns a reason and no change. The screen only sends orders and draws. The log is made of the events, so it can be translated.

**Dice come from a seed kept in the state.** The same seed and orders give the same battle. It makes tests repeatable, and reloading does not change the rolls. `Math.random`
was discarded because it allows neither.

**Two files of values.** `ruleset.json` gets only the damage bands, because they turn historical data into game values; its version becomes 0.4.0. The rest (cover,
pace, morale distance, length...) goes in `src/data/battle.json`, marked as draft.

**Damage by calibre**, up to each limit in mm: 30 → 0, 60 → +1, 80 → +2, 105 → +3, 130 → +4, more → +5; shaped charges +3. The +2 of the KwK 40, the only value in the
rulebook, is kept.

**Units are simple shapes.** One piece for each unit: a rectangle of 2.5 by 1.25 inches for vehicles and guns, and one of 2.5 by 1.5 for infantry, without facing. The
catalogue has no dimensions. Distances go between centres. Quantities of a list become separate pieces, numbered.

**A path is a line with points.** The reducer walks it in steps of a quarter of an inch, adding the part of the movement that each one uses, and stops at the first
one that is not allowed. Finding routes automatically was discarded: the player decides the way.

**Sides of a vehicle** are given by the diagonals of its rectangle, as the rulebook says, and the angle by the direction of the shot with that side: 0 below 15 degrees, -1 up to 30, -2 up
to 45 and -3 above.

**Watching** is resolved when the enemy finishes the order. The shot is made at the point of the path with the best chance to hit, and if the unit survives it completes its
movement. Interrupting the drag was discarded: it is confusing with two players on one screen.

**Artillery is left out by type** (`towed-artillery`, `sp-artillery`), and mortars by the keyword `indirect-fire`. Assault guns with howitzers take part: they shoot with sight.

**Storage as in the maps.** Key `aow:battles`, `_version` 1, `unreadable` and blocked saving. A battle keeps the whole map, and the ids of the units with their state. The profiles are read
from the catalogue, so a correction reaches battles in progress, with a notice. A battle with a unit that no longer exists counts as unreadable. Battles are not exported in this version.

**Undo** keeps the states since the last roll, in memory only.

**Deployment by turns.** The phases `initiative` and `zone` come before `deployment`. The chosen zone becomes the one of the side by exchanging those of the copy of the map, so the
first zone is always that of side A. `deploying` is the unit placed in the current go, which `next` confirms.

**Drawing** reuses `MapDrawing`, with the units as children, and `ZoomFrame`. The sides use the two colours of the zones, with a solid or a double outline.

### Draft high explosive profiles

Shots, ballistic value and distance are copied from the armour-piercing profile of each gun.

| Gun | Penetration | Suppression | Area | Taken from |
| --- | --- | --- | --- | --- |
| KwK 40 L/43 and L/48, PaK 40, KwK 37 L/24 | 3 | -2 | 4 | KwK 42 |
| KwK 38 L/42, KwK 39, PaK 38 | 0 | -1 | 2 | 57 mm M1, ZiS-2 |
| KwK 43 of the Tiger II | 4 | -3 | 8 | The other KwK 43 |
| D-5T | 0 | -3 | 4 | 90 mm M3, D-10S |
| D-25T, A-19S | 4 | -4 | 8 | Between the D-10S and the M-30 |

They are lower than the armour-piercing penetration of the same gun, so no cost changes.

## Risks / Trade-offs

- [The rules are not tested on a table] → every value is in one of two files, and the log shows each modifier.
- [Long change] → the groups of tasks can be committed one by one; the engine is finished before the screen.
- [A turn with many units takes many clicks] → units that can still do something are marked, and one key goes to the next one.
- [Watching gives a perfect shot] → it already has a -2; to be reviewed with real games.
- [Two similar entries of the KwK 43] → they stay; joining them needs a decision of the owner.
