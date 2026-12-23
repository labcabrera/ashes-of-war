## Context

The rules already ask for groups of dice with what each die needs. The dialog only knew the group in progress.

## Decisions

- **The engine explains each die.** `parts` add up to the difference between `goal` and `need`, or to `bonus`, so the screen never calculates rules. A test checks it.
- **Rerolls come from the saved state** and from how many times the group has been repeated, apart from the sequence of the next groups. Otherwise the results of a reroll would be the ones of the
  next step. They never use `Math.random`.
- **Rerolls have no limit and no cost.** The rules do not have any yet: both players decide. A group cannot be repeated after going on, since the next steps depend on it.
- **The mode is part of the first step.** Giving a target only needs that some mode can shoot at it, and the lists show the best chance. The first mode that is possible is chosen at the start.
  Another one changes the order before its first roll, so nothing has to be undone.
- **Added modifiers are part of the order** and are marked in the event of the shot. They are not kept for the next weapon, which may have another target. Smoke takes its values from the rulebook.
- **The attack is saved before its result is shown**, so that reloading there loses nothing.

## Risks / Trade-offs

- One more click for each weapon → its button has the focus.
- The log does not say that a die has been rolled again. It would need a change of the saved format.
