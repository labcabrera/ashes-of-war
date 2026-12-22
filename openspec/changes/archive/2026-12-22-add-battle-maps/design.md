# Design

## Context

See proposal.md for the motivation. The rules use free distances in inches (one inch is 25 metres), four classes of
terrain and covers of -2, -4 and -6. The application is a static site; user data lives in the browser, and the lists have a
tested way of versioning, exporting and keeping what cannot be read. A later change will put armies on these maps.

## Goals / Non-Goals

**Goals:**

- A format that the battle can use as it is: it asks for the terrain at a point, and it will need outlines for sight.
- Rules of the map without React, tested apart from the screen.

**Non-Goals:**

- Levels of height: a hill blocks sight, and the bonus for a raised position is left for the battle.
- Curved lines, free polygons, textures and images.
- Several people editing at once.

## Decisions

**Inches, without squares.** Positions are numbers in inches from the top left corner. A grid of hexagons was discarded:
the rules measure freely and depend on the angle of an impact.

**Three shapes.** An element is a rectangle or an ellipse, with centre, size and angle, or a line with points and width.
The kind decides which. They cover the ten kinds, and points and sight are easy to calculate in all of them. The outline of
woods is drawn irregular, but the effect uses the ellipse, which is shown when the element is chosen.

**Drawn as SVG.** A map has tens of elements, not thousands. SVG gives sharp zoom, theme colours, focus and names for screen
readers. A canvas would need all of that by hand, and a game library would add weight and a dependency.

**The effects of each kind live in `src/data/terrain.json`**, like the ruleset. An element only stores what the user
changed, so a correction of the rules reaches every map. The owner sets these values. The first ones are a draft:

| Kind | Movement | Cover | Blocks sight | From the rules |
| --- | --- | --- | --- | --- |
| Road, bridge | Road | None | No | Movement of roads |
| River | Impassable | None | No | Movement |
| Woods | Rough | Light | Yes | Movement |
| Hill | Rough | None | Yes | Movement |
| Ruins | Rough | Heavy | No | Movement (rubble) |
| Crater | Rough | Light | No | Movement |
| Building | Rough | Heavy | Yes | Nothing |
| Wall | Rough | Light | No | Nothing |
| Trench | Rough | Fortified | No | Cover (entrenched position) |

**Order of the list is order of drawing.** The front element at a point decides its movement. Adding the effects was
discarded, because a bridge has to cancel its river.

**Same rules of storage as the lists, with separate code.** Key `aow:maps`, with `_version`, `unreadable` and blocked saving.
The parts that do not depend on armies are taken out of `useArmyList` only if both can use them without changing how lists are
saved. Files end in `.aow-map.json` and say what they contain, so that a list is not taken for a map. Every map is
checked with a Zod schema, with limits of size and of 300 elements, because files come from other people.

**Undo keeps earlier maps in memory.** Maps are small and are never changed in place, so a list of the last 100 states is
enough. It is not saved.

**Editing in one reducer.** Pointer, keyboard and numeric fields send the same actions of `src/domain/map/edit`. A drag shows
the change as it goes, but saves and adds to the history only at its end.

**Ready-made maps are data**, one JSON file each in `src/data/maps`, checked by the same schema in the tests. Their
texts are in the translation files. The pages are loaded when they are opened.

## Risks / Trade-offs

- [The draft values are not rules yet] → they are in one file and marked as draft in it; the owner reviews them.
- [A sixth or seventh link does not fit the header between 900 and 1100 pixels] → checked in both languages; if it does not
  fit, the menu button appears from a wider size.
- [Dragging on a touch screen also scrolls the page] → only the chosen element takes the gesture; the rest scrolls or zooms.
- [The battle may need more in the format] → `_version` from the first day, and migrations with tests, as in the lists.
