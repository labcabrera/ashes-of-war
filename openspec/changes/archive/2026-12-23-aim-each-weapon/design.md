## Context

The rules let each weapon of a unit shoot once in a turn, each at its own target. The engine has an order for each shot, and the enemy on watch can answer after one.

## Decisions

- **The dialog does not block the page.** Targets are chosen on the table, so it floats over the corner where it hides less, above all enemies, and can be dragged. Below the `lg` width there is no room and it
  goes under the table.
- **Targets are not part of the battle.** They are kept by the screen until the phase ends, so the saved format does not change. Reloading loses the targets, never a shot.
- **One button shoots every weapon with a target**, in the order of the profile. The engine receives the usual orders one by one. It stops when the enemy on watch has to decide, and the
  remaining targets are kept.
- **A weapon whose target has been destroyed by another one does not shoot**, and is left without a target to be given a new one.
- **The ammunition starts as the first one that can shoot at the target.** The player chooses it when the weapon is fired.
- **Shots from watch keep their panel**: there is a single target and a single shot.

## Risks / Trade-offs

- The dialog hides part of the table → it can be moved, and the targets are also in the list of the side panel.
