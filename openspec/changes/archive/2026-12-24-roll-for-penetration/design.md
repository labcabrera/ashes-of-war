# Design

## Context

`strikeArmour` receives the margin of every hit on a vehicle, and knows at once which ones go through: `penetration + angle + margin - armour > 0`. It asks for the resilience of those that are stopped and for the damage of the rest. What exceeds the
armour is also added to the damage. The event `armour` keeps each value but no die.

## Goals / Non-Goals

**Goals:**

- One die for each hit on armour, seen and explained like the others.
- No saved battle is lost.

**Non-Goals:**

- Balancing weapons, hit points or costs again. The table of `proposal.md` is what the change does.

## Decisions

**D6 - 3 and not a plain D6.** A plain D6 adds 3.5 on average without raising the armour: a T-34/76 would go through the front of a Tiger I with 75 % of its shots, and a Panzer IV G would destroy a T-34/76 with one shot half of the times. Raising every armour by 3
gives the same results, but the values of the catalogue are the thickness of the plates divided by 10 mm, and would stop meaning it.

**The die is not open**, and a 1 does not fail by itself: it is a result between -2 and +3. An open roll would let any gun go through any armour.

**More damage and not more penetration.** A plain D6, or D6 - 1, is as lethal but gives a T-34/76 the front of a Tiger I in 4 to 6 turns. With this table flanking is worth it: 3.7 turns from the side and 8.2 from the front. A critical hit that destroys is easy to
remember and saves a roll. Lower levels (4 and 8) were discarded: a Tiger I would destroy a T-34/76 in its first turn almost 8 times of 10.

**A D3 is half of a D6**, rounding up, so that players only need the usual dice. The request says so (`isD3`), the die is still entered as a D6 and its worth is shown under it.

**Towed weapons hit by armour-piercing ammunition** follow the same table, as before.

**The excess includes the die**, so a good roll also does more damage. It is the same number that has gone through the armour, as in the example of the rulebook.

**Without armour there is no die.** Unarmoured vehicles and towed weapons hit by armour-piercing ammunition have an armour of 0. A die would only stop weak weapons (penetration 2, with a 1) for no reason that a player could understand.
High explosive with penetration 0 and no margin, which was stopped by nothing, goes through too.

**A new step of the dialog**, `penetration`, for every hit at once. The die shows what is added to it (`parts`: penetration, angle, margin and -3), the armour as its goal and what is needed. `need` is the armour + 1 less the sum of the parts: 1 or less always goes through and more than 6 never does, and
both are rolled anyway because the die also counts for the damage. The dice of damage and of resilience come after it and keep showing the comparison with the armour, die included.

**Before shooting**, `FireModes` keeps showing the penetration against the armour, with the die as "D6 - 3".

**Saved battles, version 4.** The event `armour` has an optional `die`, with its roll and its modifier, and its damage says if it `destroys`. Those of versions 1 to 3 do not have them and are read as they are: their text does not change. No other migration is needed, since a roll is resolved in one order and is never saved halfway.
Repeating the same order from the same state of the dice gives another result, but the battle keeps its state after each step, so nothing already seen changes.

**The value goes in `battle.json`** as `penetrationDie: -3`, beside `maxMargin`, and the test that compares the rulebook also checks it, with the summary of the wiki.

## Risks / Trade-offs

- [Fronts that were safe can be pierced] → It is what the owner wants of the die. The averages are in the tests, so that any later change of values shows its effect.
- [High explosive has penetration 0 and can go through up to 5 points of armour with the best roll and margin, instead of 2] → It only matters against light vehicles. If it is too much, it is a change of the values of that ammunition.
- [One more step in each attack] → Every hit is rolled at once, and only against armour.
- [The example of the rulebook no longer penetrates with its dice] → It is written again with a roll that does.
