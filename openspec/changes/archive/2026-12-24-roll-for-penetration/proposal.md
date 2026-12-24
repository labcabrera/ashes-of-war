# Proposal

## Why

The rulebook rolls a die to penetrate armour, and its example adds it, but battles compare fixed values: the same shot at the same distance goes through or not depending only on the margin of the hit. The owner has decided that
**penetration has a die**, as **D6 - 3**: it adds uncertainty and keeps almost the same average, since armour has the values it was designed with.

The owner also wants guns to be **more lethal against vehicles**. Raising the damage does it without taking its value from the armour, which a higher penetration would.

## What Changes

- A hit on armour adds **D6 - 3** to the penetration, the angle and the margin. It goes through when the total exceeds the armour, as now.
- **Damage is higher**, with the same three levels:

| Total | Now | New |
|---|---|---|
| 0-6, superficial | 1 hit point | D3 |
| 7-10, normal | D6 | D6+3 |
| More than 10, critical | D6+6 | Destroyed |

- The dialog of the dice has a new step, after the shots and before the damage or the check of resilience. A critical hit has no roll of hit points.
- A target **without armour** is not rolled for: everything goes through.
- The chapter of heavy fire and the summary of the wiki have both rules, and their examples are calculated again.
- Battles that have started go on, with the new rules. Their log keeps its hits as they were.

**The balance changes.** Mean turns to destroy a target that does nothing with one gun, from the front unless it says otherwise, and chance to do it in a single turn:

| Duel | Now | New |
|---|---|---|
| Panzer IV G against T-34/76 of 1942, 24" | 2.8 (25 %) | 2.0 (46 %) |
| T-34/76 of 1942 against Panzer IV G, 24" | 8.9 (3 %) | 4.0 (20 %) |
| Tiger I against T-34/76 of 1942, 24" | 1.7 (53 %) | 1.4 (69 %) |
| T-34/85 against Tiger I, 24" | 2.5 (16 %) | 1.7 (53 %) |
| Panther G against T-34/85, 48" | 4.7 (5 %) | 2.6 (27 %) |
| T-34/76 of 1942 against the side of a Tiger I, 24" | 7.3 (0 %) | 3.7 (10 %) |
| T-34/76 of 1942 against Tiger I, 24" | never | 8.2 (1 %) |
| Panzer IV G against IS-1, 24" | never | 5.5 (8 %) |
| T-34/76 of 1942 against Panther G, 24" | never | never |

Out of scope: the values of weapons and armour, and costs. Hit points are worth less now that a critical hit ignores them, and each one still costs 1.5 points: heavy vehicles are somewhat expensive, to be reviewed after playing.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `battle-rules`: penetration has a die, and damage is higher.
- `battle-play`: its step in the dialog, its text in the log, and battles saved before.

## Impact

- `src/data/battle.json` and its schema: the modifier of the die and the damage.
- `src/domain/battle`: `fire.ts` (`strikeArmour`, `effectRolls`), `dice.ts` (kind of roll and its parts), `types.ts`, `schema.ts` and `store.ts`, with version 4 of the saved battles.
- `src/components/battle` (`FireModes`, `RollSum` and the dialog of the dice), `src/utils/battleText.ts` and both translation files.
- `public/content/rules/es/heavy-fire.adoc`.
- `tests/domain/battle/battle.test.ts` (averages, and the front of the Tiger I that nothing could pierce), `tests/data/battle-rules.test.ts` and `e2e/battles.spec.ts`.
