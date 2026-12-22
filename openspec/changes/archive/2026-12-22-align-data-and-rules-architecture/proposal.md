# Proposal

## Why

Game values must stay coherent with historical data while the rules are being playtested, but today only
movement and armour are calculated, their results are stored next to the source data and go stale (7 vehicles
already have), and the coefficients live in code. Search and list building also lack what players need to use
those values: filters are lost on navigation, resource limits ignore the size of the list, and company
rules are not applied.

## What Changes

- Catalogue files hold historical facts and hand-written game values; calculated values are no longer stored.
- All balance coefficients move to one versioned `ruleset.json`. Movement, armour, penetration, target size,
  hit points and vehicle cost are calculated from it.
- Hand-made exceptions to a calculated value are explicit and carry a reason.
- **BREAKING** (data model): weapons replace `hitOn` with a `ballistic` bonus, and units gain a `toHit`
  value, as the shooting rules describe. Penetration decreases with distance.
- Cross-country movement uses the historical off-road speed instead of 75 % of road speed.
- New balance page: change coefficients, see the effect on every unit, and export the ruleset.
- Unit search: filters in the URL, a year filter that excludes units, filtering by weapon, and sorting.
- Army builder: resource limits scale with the points of the list, companies are validated against their
  rules, and units can be searched when adding them. Lists can be duplicated, printed and backed up.
- Known data errors are corrected: Sherman and Stuart armour, IS-1 armour slope, and service dates.
- Rules chapters are updated to match the values shown in the app.
- Lint, tests, build and data checks run on every push.

## Capabilities

### New Capabilities

- `historical-catalogue`: what historical data an entry holds and how it is validated.
- `game-ruleset`: how game values are obtained from historical data, coefficients and exceptions.
- `balance-lab`: page for trying out coefficients and exporting them.
- `unit-search`: finding, filtering and sorting units.
- `army-builder`: composing a list within its points, resource and company limits.

### Modified Capabilities

- `saved-armies`: lists record the ruleset version, storage failures are reported, and lists can be backed up.

## Impact

- Every JSON file in `src/data/{vehicles,towed,infantry,weapons,companies,army-types}` and their types.
- New `src/domain` (calculation, budget and validation without React); `src/utils/conversions.ts` and the
  `update:game-data`, `set:unit-resilience` and `migrate:unit-check-values` scripts are removed.
- Unit, weapon, comparison and army builder views; a new `/balance` route.
- `aow:armies` moves to storage version 4, with a migration from versions 1 to 3.
- Spanish rules: shooting, light fire, heavy fire, movement and unit profile chapters.
- New dependency: Zod. `.github` is no longer ignored by git.
