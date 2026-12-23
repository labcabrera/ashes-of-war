## Context

Dragging a unit moves it. Turning is free in the movement phase and does not count as moving. The rules give infantry no facing: it shoots in any direction and has no armour by sides.

## Decisions

- **A handle in front of the unit.** Pressing the secondary button on a place was ruled out because nothing shows it and fingers do not have one, and dragging from the unit because it
  already moves it. The buttons and the R key stay for steps of 15 degrees and for the keyboard.
- **One order when it is released**, so that undoing goes back to the previous facing.
- **Behind the unit when there is no room in front**, at the edges of the table.
- **Out of the zone, the last valid place of the line to the pointer.** The nearest place of the zone was ruled out because it can be in another direction. The place is valid when the
  engine accepts the movement, so other units and the state of the unit count too.

- **Infantry turns only its arrow.** The room it takes does not turn, so that turning never makes it overlap another unit, and its fire does not change: a front arc for it would be a rule for
  the owner to decide.
- **Undoing under the unit only takes back that unit.** The turns of others since then are kept.
- **A click on the map deselects, also inside the zone.** A mouse moves units by dragging them. Fingers cannot drag them, so in the zone they still trace the way.

## Risks / Trade-offs

- The handle can be over another unit → that unit can still be chosen in the list.
