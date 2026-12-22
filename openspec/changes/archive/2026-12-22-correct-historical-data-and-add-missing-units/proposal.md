# Proposal

## Why

A review of the 94 units against WikiTanks and other sources (`docs/reports/informe-unidades-historicas.md`) found 53 with
wrong or unsupported data. Armour, movement and cost are calculated from that data, so the errors reach the table:
the T-34-76, for example, has 15-20 mm sides instead of 45 mm. The catalogue also lacks units as common as the KV-1,
the T-26, the Hetzer or the late Panzer IV, and the United States has nothing but tanks.

## What Changes

- WikiTanks becomes the reference for armoured vehicles, anti-tank guns and aircraft. Its values replace the current
  ones wherever it gives them, including those within the 10 % margin the review accepted.
- Armour plates are recorded with one convention, so units can be compared with each other.
- Wrong guns are corrected (T-34-76 of 1941 and 1942, M4A3 Sherman) and missing secondary machine guns are added.
- Every infantry unit gains a sourced historical profile; the weapons and years that contradict it are corrected.
- Sources that no longer exist are replaced.
- 40 units are added: the high-priority gaps of Germany (13), the Soviet Union (14) and the United States (13), with
  the 24 weapons they need.
- Costs change, so players are told when they open a list made earlier. No unit id changes and no list loses units.

Out of scope: factions that have no units yet, the medium-priority gaps, new companies, and changes to formulas or
coefficients.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `historical-catalogue`: which source prevails, how plates are recorded, what infantry must state, and which units
  the catalogue must cover.
- `saved-armies`: corrections of catalogue data that change points are announced like changes of the ruleset.

## Impact

- `src/data/{vehicles,towed,infantry,weapons}`: corrections in most vehicles, all infantry, and 64 new files.
- `src/data/ruleset.json`: only its `version`.
- `src/data/companies/german`: the 8 cm mortar slot stops accepting the 5 cm mortar.
- `src/domain/schema`: infantry must have historical data.
- `src/i18n/{en,es}/descriptions.json`: texts of the new units and weapons.
- `tests/fixtures`: both snapshots change and must be reviewed.
- Hand-written values of the new units and weapons need the approval of the project owner.
