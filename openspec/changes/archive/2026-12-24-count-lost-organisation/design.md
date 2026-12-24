# Design

## Context

See `proposal.md` for the reasons. `BattleUnit` keeps `disorder`, the points lost, from 0 to 6, and `hitPoints`. `UnitBars` (panel) and `StateMarks` (table) draw `MAX_DISORDER - disorder`. In infantry, organisation cannot be recovered
below the hit points lost (`leastDisorder`).

## Goals / Non-Goals

**Goals:**

- The screen shows what a player would have beside the unit on a real table.
- The state of a unit is understood without its panel, and without colours.

**Non-Goals:**

- Changes in `src/domain/battle` that alter a result, or in any saved format.
- The bonus of the command.

## Decisions

**Red counters come from the hit points.** For infantry, red is the hit points lost, 6 at most, and blue is `disorder` minus red. Nothing new is saved. It is always right because a casualty of infantry comes with at least one point lost,
or happens with 6, and recovering never goes below the casualties: comparing both ways of counting in every state that infantry of 1 to 12 hit points can reach gives the same total and the same casualties. The calculation goes in
`src/domain/battle`, beside `leastDisorder`, so that both drawings use it, and never gives less than 0.

**What each kind of unit shows:**

| Unit | Hit points | Lost organisation |
|---|---|---|
| Infantry | A row of squares, only after its first casualty: filled for each one lost, empty for each one left | Blue circles for the rest |
| Vehicle | Bar, as now | Blue circles |
| Towed weapon | Bar, as now. The casualties of the crew stay as text | Blue circles |

The empty squares are needed because squads have 3 or 6 hit points: two casualties are almost nothing for some and nearly the end for others. On a real table that is read in the profile. A single row without them was discarded for this reason.

**The colour is not the only sign.** Casualties are square and organisation is round. Red already means what is missing in every theme, and blue is the colour that organisation has today.

**On the table**, counters go where the bars are, under the unit: first the squares and then the circles, centred, with the size of a piece of the bar at least. A unit that has lost nothing shows only what its kind keeps, so untouched infantry has nothing under it.

**In the panel** there are always two lines, also at 0, so that the panel does not change its height: "Hit points: 5 of 6" and "Organisation lost: 5 of 6". The second says how many are casualties, if there are any. Each one is a `meter` with its text.
The value of organisation goes up when things go wrong, the opposite of hit points: that is why its name says "lost" and it is drawn with counters and not as a bar.

**The rulebook** keeps its table of effects and adds the short way to remember it: -1 for every two counters, rounding up, and with six the unit does not shoot. It recommends counters, and allows a blue die with the points lost.

**Texts are checked.** `tests/data/battle-rules.test.ts` keeps comparing the values. A new check makes sure that the chapter does not talk again about a value that is left.

## Risks / Trade-offs

- [Six circles and six squares take more room than two bars] → They are only drawn when something is lost, and the browser tests look at two squads side by side.
- [Small counters are hard to see with the whole table on the screen] → They have at least the size of a piece of the bar, and grow with the zoom like the rest of the unit. Look at them at 1400 by 900.
- [Players of earlier battles find the opposite of what they knew] → The name in the panel says "lost". Saved battles do not change.

## Open Questions

- The crew of a towed weapon could count its casualties as red counters too. That would stop it from recovering those points, which changes a rule: it is left as it is.
