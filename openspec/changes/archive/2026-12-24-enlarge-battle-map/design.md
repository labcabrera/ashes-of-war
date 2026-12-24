# Design

## Context

See `proposal.md` for the reasons. `ZoomFrame` makes the SVG larger inside a box with scroll. `BattleGame` (886 lines) has the table, the orders and the column. The pointer already chooses, drags and turns
units, and a click out of them deselects. The map is an SVG, so it is always sharp: what is missing is size and detail.

## Goals / Non-Goals

**Goals:**

- The whole table is seen as large as the window allows, without scrolling the page.
- Nothing that can be done today is lost, with the pointer or with the keyboard.

**Non-Goals:**

- Changes in `src/domain/battle` or in any saved format.

## Decisions

**A camera instead of scroll.** A frame, `MapFrame`, keeps the centre and the scale, and writes the `viewBox` of the SVG without rendering React again. The SVG fills its box, so the empty margins are also table when zooming in.
`pointOf` uses `getScreenCTM`, which already works with any `viewBox`. Scaling with CSS was discarded, since it makes the drawing blurred while it changes. The scale goes from the whole table to
8 times, without steps. Enlarged, any place of the table can be taken to the middle, but not further. The place and the zoom are not saved.

**What the left button does** depends on where it is pressed:

| Pressed on | Drag | Click |
|---|---|---|
| A unit that can move, or that is being deployed | Moves it, as now | Chooses it |
| The handle of a unit | Turns it, as now | - |
| Anything else, other units included | Moves the table | As now: chooses, deselects or places |

A drag starts after 3 pixels, as it does with units, and moving the table never deselects. The middle button always moves the table, also over a unit.

**The wheel** zooms towards the pointer, with a listener that is not passive, so that the page does not scroll. The buttons stay, with a new one that shows the whole table. Keys: `+`, `-` and `0`,
and the arrows move the table when no unit uses them. On a touch screen a finger moves the table and two zoom.

**One floating panel.** It is a dialog that does not block the table, 340 pixels wide. It has the name, the two bars, the orders of the phase (weapons included) and the profile, folded. It is placed in the corner that hides less, with the
calculation that `WeaponsDialog` has today, and does not change while the same unit is chosen. The reaction of a unit on watch uses the same panel, even without choosing.

**The bars** have ten pixels of height, a number and a name: hit points in `sand`, and organisation in `blue`, which already means own forces. Organisation is what remains, 6 less the points lost, so that both bars
are emptied when things go wrong. They have a mark for each point. The crew casualties of a gun stay as text, because they are not its hit points. On the table, the lower bar is divided in one piece for each point, so that they are told apart without colour.

**List of units and log** are drawers over the table, opened with buttons of its bar. Only one is open at a time. The last event of the log is always seen in a line at the bottom.

**Deployment** keeps the units of each side at their edge of the table, and the table takes the room between them.

**Detail by zoom.** From 2 times, the drawing adds what is not needed from far: single trees in the woods, tiles in the roofs, rubble in the ruins, and the grid of one inch. Its limits never
change, because they decide the movement and the sight. Patterns are drawn in inches, as today. Outlines of units, zones and terrain divide their thickness by the zoom, with a CSS variable: `vector-effect` would measure them in pixels, also in the small drawings.

**Hills** use a new colour of each theme, `relief`, between `panel` and `line`: thin contour lines, a very light fill, and short strokes downhill that tell them apart without colour. They are drawn under any other terrain only in
their tone: the order of the elements does not change, since it decides the movement.

**Steps of the editor.** They replace the switch of whole inches and are remembered while the page is open. Pressing Shift while dragging ignores them. Angles stay as whole degrees: one degree moves the
end of a wall of 12 inches a tenth of an inch, and tenths of a degree would need another version of the saved maps and battles.

**`BattleGame` is divided**: `BattleTable` (drawing), `UnitPanel`, `UnitOrders`, `TableTools` and `BattleBar`. The state, the pointer and the orders stay in `BattleGame`.

## Risks / Trade-offs

- [Dragging a unit by mistake when moving the table] → Only units that can move are dragged, the middle button never does, and the movement can be undone.
- [The panel hides part of the table] → It takes the emptiest corner, can be closed, and the table can be moved.
- [The wheel no longer scrolls the page over the table] → The page has nothing else to scroll during a battle.
- [Drawing trees and tiles is slow in a map with 300 elements] → They are patterns, which cost the same in any element. Measured: 21 ms for each step of the wheel (median), without cutting what is out of sight.
- [The browser tests calculate places from the width of the table] → They will use the matrix of the SVG instead.
