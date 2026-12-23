## Context

`walk` follows a path that the player has traced and `planMove` decides whether it is allowed. The old zone tried 48 straight lines.

## Goals / Non-Goals

**Goals:** a true zone, moving with one gesture, the rules of a unit at hand.
**Non-Goals:** new rules of movement, dragging with a finger, avoiding the enemies on watch by itself.

## Decisions

- **Search on a grid of half an inch, with straight lines between turns.** Plain steps to the neighbours would make an octagon of a circle. Each point tries first the line
  from the last turn.
- **The search does not decide.** Its path is sent as an ordinary `move` order, so the engine checks it as always.
- **Dropping moves at once.** It can be undone, unless an enemy on watch has shot. Pressing a place only traces the way, to see it before.
- **Out of the zone nothing happens**, except within one inch, which counts as the edge: it is hard to drop just on it.
- **Shift and click add a point in a straight line**, for those who want another way.

## Risks / Trade-offs

- The search repeats what stops a unit → a test compares its paths with `walk` on every ready-made map.
