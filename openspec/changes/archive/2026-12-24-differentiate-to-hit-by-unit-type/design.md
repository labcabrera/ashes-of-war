# Design

## Context

See `proposal.md` for the reasons. `toHitValue` in `src/domain/ruleset/to-hit.ts` calculates the to-hit from `ruleset.toHit`, which has one number for infantry, towed weapons and aircraft, and bands by weight
for vehicles. The bonuses against infantry are in `src/data/battle.json` (`open` and `exposed`). The balance page builds its fields from the shape of the ruleset and keeps a draft of it in the browser.

Measured with the real engine, 24 inches, three turns of fire, share of targets out of combat:

| Shooter and target | Open: before, after | Light cover: before, after |
|---|---|---|
| Soviet rifles at grenadiers | 35 %, 35 % | 0 %, 0 % |
| Soviet rifles at a PaK 40 | 26 %, 73 % | 0 %, 5 % |
| Soviet rifles at a PaK 43 | 26 %, 89 % | 0 %, 16 % |
| MG 34/42 team at Soviet rifles | 51 %, 51 % | 1 %, 0 % |
| MG 34/42 team at a ZiS-3 | 20 %, 46 % | 2 %, 5 % |
| Panzer IV G at a ZiS-3 | 75 %, 97 % | 41 %, 70 % |

The Panzer IV G shoots armour-piercing shells and its two machine guns.

One turn of fire on an intact squad, hit points and organisation lost:

| Shooter | Open | Light cover | Heavy cover |
|---|---|---|---|
| MG 34/42 team at Soviet rifles | no change | 0.10 / 1.59 | 0.04 / 1.45 |
| Grenadier squad at Soviet rifles | no change | 0.13 / 1.83 | 0.05 / 1.61 |
| Soviet rifles at grenadiers | no change | 0.11 / 1.00 | 0.04 / 0.78 |

## Goals / Non-Goals

**Goals:**

- The type of a unit can be told from its to-hit: infantry, then guns and vehicles by size.
- Infantry in the open is hit exactly as before, and tanks other than the ten listed keep their duels.

**Non-Goals:**

- Costs, heights of the vehicles, and any other ballistic than that of the ZiS-2.

## Decisions

**Bands for towed weapons, as vehicles have.** `towed` is replaced by `towedBands` and `heavierTowed`, with the same shape as `vehicleBands` and `heavierVehicles`:

```json
"toHit": {
  "infantry": 8,
  "aircraft": 7,
  "towedBands": [{ "maxTons": 0.7, "value": 6 }, { "maxTons": 3, "value": 5 }],
  "heavierTowed": 4,
  "vehicleBands": [{ "maxTons": 10, "value": 6 }, { "maxTons": 35, "value": 5 }],
  "heavierVehicles": 3
}
```

All the towed weapons have their weight in `historical`. By type (anti-tank, anti-aircraft, artillery) instead of weight, a PaK 36 and a PaK 43 would be equal. A towed weapon without weight takes the first
band, as vehicles do today.

**Bonuses up by 1 in `battle.json`:** `open` 2 and 5, `exposed` 4. The need of every shot at infantry in the open stays the same, so the lethality approved in the last change is kept. Keeping the bonuses would
have made machine guns much weaker in the open: 22 % of squads out of combat instead of 74 % with a grenadier squad.

**Dashing in cover goes up too**, so that a squad that runs through a wood is hit as before.

**Old drafts of the balance page are completed.** `completed` in `useRulesetDraft.ts` already does it for damage. When there is a `towed`, it is removed and the published bands are added. Without it, the draft would be
discarded in silence, since the schema is strict.

**Ruleset version 0.6.0.** Lists and battles saved before show their notice. The saved format does not change: units take their to-hit from the catalogue, and the events of the log keep the value they had.

## Risks / Trade-offs

- [The ZiS-3 loses many duels in light cover against a Panzer IV G: it wins 27 % instead of 55 %] → Dug in, it keeps 58 %. The owner knows it, and the band can be tried out in the balance page.
- [The T-34-85 takes 9 turns to destroy for a Panzer IV G instead of 6] → Approved by the owner. A lower limit would make the earlier T-34 easier to hit, which already lose that duel.
- [The T-34-85 also lasts longer against a Panther G at 48 inches: 4.8 turns instead of 3.7] → Accepted by the owner for now.
- [Guns are worth less for the same cost] → The owner will review the costs after playing.
- [Automatic fire at high cadence suppresses a squad in cover about 20 % less] → It still takes more than one point of organisation in each turn.
- [A gun in the open can be harder to hit for a machine gun than a squad] → Wanted: guns have a shield, and the bonus of machine guns was approved for infantry.
