# Proposal

## Why

The lists and the maps can be made, but there is no way to try them: costs and values are only corrected with games on a
table. A simulator for two players on the same screen lets the owner test the rules and the balance soon, and lets players
try their lists. The rules had gaps and contradictions that made it impossible; the owner has approved draft rules for them.

## What Changes

- A new Battles section: choose a map and two saved lists, deploy, and play eight turns each in turns, on the same screen.
- The application measures, checks sight, cover and terrain, rolls the dice and explains every result in a log.
- Movement at three paces, direct fire with light and heavy weapons, organisation, casualties, morale, and four actions:
  aim, watch, dig in and reorganise.
- Weapons get a damage value, calculated from their calibre with coefficients of the ruleset.
- Eleven guns without high explosive ammunition get a draft profile, for the owner to correct.
- The rules chapters of shooting, light and heavy fire, organisation, morale, movement, actions and turns say the same as
  the simulator. Morale stays: organisation is the ability to act together, and morale the will to keep fighting.
- Battles are saved in the browser after each step and can be continued.

Not included: indirect fire, aircraft, assault, carrying troops, ambush, chain of command, breakdowns, smoke, missions other
than annihilation, an opponent played by the computer, and playing from two devices.

## Capabilities

### New Capabilities

- `battle-rules`: how movement, sight, fire, damage, organisation, morale and actions are resolved in a battle.
- `battle-play`: preparing, playing, saving and finishing a battle on the screen.

### Modified Capabilities

- `game-ruleset`: weapon damage is calculated from the calibre.

## Impact

- New: `src/domain/battle`, `src/data/battle.json`, `src/components/battle`, `src/hooks/useBattles.ts` and two pages.
- Changed: ruleset (new version) and its schema, eleven weapon files and the values fixture, the weapon page, eight rules
  chapters, `App.tsx`, header, footer, both translation files, `AGENTS.md`.
- A new browser key, `aow:battles`. Saved lists, maps and the cost of the units do not change. Lists made before show the usual
  notice of a new ruleset. No new dependencies.
