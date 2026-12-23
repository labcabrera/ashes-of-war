## Context

Both formats refuse data of a later version, so that an old page does not lose what it does not know.

## Decisions

- **The player is optional** in lists and battles, and a battle keeps its own copy, as it does with the name of the list. Earlier versions only lack this field.
- **The page keeps its main heading for screen readers**, without taking room.
- **Two groups of steps**: initiative, zones and deployment before the first turn, and the four phases of a turn after it.
- **The orders go under the units of the side that deploys**, and its warnings with them, so that everything is beside the table. The rest goes under it.
- **The units of the other side are shown but cannot be used.**

## Risks / Trade-offs

- With 900 pixels the columns are narrow and have one unit in each row → they scroll.
- A page of an earlier version, still open, cannot read lists saved by this one. It says so and does not write over them.
