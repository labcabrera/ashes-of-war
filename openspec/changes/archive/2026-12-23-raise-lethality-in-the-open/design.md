# Design

## Context

See `proposal.md` for the reasons. `planShot` in `fire.ts` gathers the modifiers of a shot and `suppress` resolves the checks of infantry and crews. The dice are asked for in groups (`dice.ask`), and
the dialog, the replay of an order and the saved state depend on that order. The values live in `src/data/battle.json`, and a test compares them with the rulebook.

The rules were measured on a patched copy of the engine, with these averages for one turn of fire at 24 inches on an intact squad of 6 hit points:

| Shooter | Open: hit points / organisation | Light cover | Heavy cover |
|---|---|---|---|
| MG 34/42 team, high cadence, against Soviet rifles | 1.80 / 4.95 | 0.13 / 1.94 | 0.06 / 1.88 |
| Grenadier squad, high cadence, against Soviet rifles | 2.39 / 5.40 | 0.17 / 2.22 | 0.09 / 2.11 |
| Soviet rifle squad against grenadiers | 1.25 / 3.77 | 0.10 / 1.00 | 0.05 / 0.90 |

They include that a 1 never completes a hit, which the owner added after the first measures: it only lowers the fire that needs a 7, such as that of rifles in light cover.

## Goals / Non-Goals

**Goals:**

- Every new number is in `battle.json`, so that the owner can adjust it after playing.
- The implementation gives the averages of the table.

**Non-Goals:**

- Marking weapons by hand as automatic, or adding keywords to them.
- Changing what the rules do to vehicles.

## Decisions

**New values in `battle.json`.** `turns` becomes 6, and these are added:

```json
"open": { "infantry": 1, "machineGun": 4 },
"naturalOneDisorder": 2,
"save": { "light": 3, "heavy": 2, "fortified": 2, "explosive": 1, "closeRange": 8 },
"automaticIgnoresCover": 4
```

**Automatic fire is deduced.** It is a profile without penetration and with a negative suppression. Together with the existing `isMachineGun`, it separates machine guns from submachine guns without changing the
data. The +4 is only for machine guns: with it, the 70 dice of a PPSh squad would destroy anything in one turn. *Alternative:* a keyword for each weapon, rejected because it can contradict the profile.

**One modifier for the target in the open.** `planShot` gets a new key, `open`, and only the highest of `open` and `exposed` is added. `extrasFor` stops offering `exposed` when `open` is present. A dashing unit in cover
keeps its +3, as now. *Alternative:* raising `exposed`, rejected because the players must see why they have the bonus.

**The cover shown is what is left.** For automatic fire the `cover` modifier is `min(0, cover + 4)`, so it disappears in light and heavy cover. Vehicles keep the whole modifier, also those without armour.

**Saves are asked for in one group.** Which checks cause a casualty does not depend on the saves, because the organisation is lost anyway. `suppress` first goes over all the checks, then asks for one die of the new kind `save`
for each casualty, and then applies them in order until the unit is out. The dice left over do nothing. *Alternative:* one die after each check, rejected because it would open the dialog many times.

**Saves apply to every casualty**, also those of a unit without organisation left. Cover then keeps units alive, and concentrated fire drives them out through morale.

**The event of the check gets `saves`**, with the dice and what they needed, only when there were any. Events without it are shown as before.

**Battles version 3.** The new kind of roll and the new field change the saved format. Versions 1 and 2 are read without changes. Nothing is recalculated in old logs.

**The ruleset goes to version 0.5.0.** The notice of old battles depends on this version. Lists show their notice too, although no cost changes. *Alternative:* a separate version for the values of the battle, rejected
because the ruleset version already means "the rules have changed" for players.

## Risks / Trade-offs

- [Two sides in cover do not decide a battle by shooting] → It already happens today. The change of the objectives answers it, and should be published with this one.
- [Crossing open ground is almost impossible: 1.9 of 3 squads are lost even with support] → Intended. The value `open.machineGun` graduates it: +3 or less has little effect on the MG 34/42 with high cadence, because a 6 and a 7 have the same chance.
- [The measures did not include whole battles with manoeuvre] → The owner confirms the length of 5 or 6 turns by playing. The values stay marked as draft.
- [Tanks with several machine guns are worth more than their cost, which does not count them] → Costs are reviewed after the first games.
- [Players with a version in progress see different rules] → The existing notice says so.

## Migration Plan

Battles of versions 1 and 2 are read as they are and saved as version 3. An older application does not overwrite version 3: it blocks saving, as with any unknown version. Going back only needs the previous values in the data file.
