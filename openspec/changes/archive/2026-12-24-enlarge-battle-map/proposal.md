# Proposal

## Why

The table is the place where a battle is played, and it takes less than half of the screen: 1134 by 757 pixels in a window of 1920 by 1080. The rest goes to the column of the right, always
there, to empty margins and to texts. The zoom has five fixed steps, only with buttons, and the table is moved with scroll bars. The state of the chosen unit is a sentence, its profile is a
column of more than 1,600 pixels, and hills are drawn with lines almost as strong as those of the units.

## What Changes

Asked by the owner:

- The table takes all the room under the bar of the phases. The column of the right disappears.
- The orders and the state of a unit are in **one floating panel**, only while a unit is chosen.
- The panel shows **two bars**, hit points and organisation, instead of a sentence.
- The wheel zooms towards the pointer, and dragging with the left button moves the table.
- Terrain is drawn with more detail when it is seen from near.
- The editor lets users choose the step of positions and sizes (1, 1/2, 1/4 of an inch or free) and that of the angles (15, 5 or 1 degree).
- Hills have a dim colour that stays behind the rest.

Suggested after looking at the screen:

- The list of units and the log open with a button, over the table.
- The full profile of the unit is folded in its panel, and the weapons of the combat phase are in the same panel instead of in a second one.
- Units on the table show the same two bars, instead of a bar and a number.
- The help of the keys opens with a button, and the hint of the phase takes one line.
- Deployment zones are only drawn until the battle starts.
- Outlines keep their thickness on the screen when zooming in.

Out of scope: rules, saved formats, playing in small windows, and photographs or textures for the terrain.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `battle-play`: room of the table, zoom, floating panel and bars.
- `battle-maps`: detail of the terrain, hills, and steps of the editor.

## Impact

- `src/components/battle` (above all `BattleGame`, `BattleUnits`, `WeaponsDialog`, `UnitRules`, `UnitRoster`, `BattleLog` and `ReservePanel`) and `src/pages/BattlePage.tsx`.
- `src/components/maps`: a new frame with zoom that the battle and the editor share, `MapDrawing`, `ElementShape` and `MapEditor`.
- `src/theme.ts` for the colour of the hills, and both translation files.
- `e2e/battles.spec.ts` and `e2e/maps.spec.ts`, which look for units in the column and calculate places of the table from its size.
