## Context

An order was resolved at once with dice that depended only on their saved state. Some steps depend on the previous ones: a six is rolled again and a hit that penetrates needs its damage.

## Decisions

- **The rules ask for groups of dice.** `followsWith` repeats the order with the groups already rolled and, when one is missing, gives back what it needs. The engine has no state between steps,
  and nothing changes in the battle until the order ends.
- **Random results are still those of the saved state**, which advances the same with results entered by hand. Reloading does not change them, and what has been rolled cannot be undone.
- **Dice of the same step are asked together**, so that a machine gun is one dialog and not eighteen. All the hits of a shot are rolled even if the first ones already destroy the target; the
  rest do nothing.
- **An order can be left before its first roll, and not after.**
- **Entered results are trusted.** Only 1 to 6 are accepted.

## Risks / Trade-offs

- Reloading in the middle of a shot leaves the order without being done. Its random dice are the same if it is repeated, but the player can choose another order. Avoiding it needs a change of
  the saved format, and both players look at the same screen.
- More clicks for each shot → the next button always has the focus, so Enter is enough.
