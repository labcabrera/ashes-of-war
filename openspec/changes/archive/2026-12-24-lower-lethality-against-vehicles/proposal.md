## Why

Shots at vehicles are too lethal: a Panzer IV G destroys a T-34/76 in one shot out of two at 24 inches. The base penetration follows the historical tables, but the
margin of the hit and the die are added to it, so each shot goes through 20 to 30 mm more than its table says. Hitting is almost automatic too: only a 1 fails.

## What Changes

- The to-hit of vehicles goes from 6, 5 and 3 to 7, 6 and 5 (up to 10 tonnes, up to 35 and heavier).
- The ruleset has a `reduction` of the calculated penetration, of 1 point.
- The armour-piercing ammunition with hand-written penetration loses 1 point too, so that it does not gain against the calculated one.
- The cost of vehicles falls 1 or 2 points with their penetration. The version of the ruleset becomes 0.7.0, and lists made before show a notice.
- The rulebook and the wiki have the new values and examples.

Towed weapons, infantry, aircraft, shaped charges, rockets and high explosive do not change.

## Capabilities

### Modified Capabilities

- `game-ruleset`: to-hit of vehicles and reduction of the penetration.
- `battle-rules`: examples with the new values.

## Impact

`src/data/ruleset.json`, its schema and `penetration.ts`, 16 weapons, the rulebook, the wiki and the tests. The saved formats do not change. Drafts of the
balance page from before keep a reduction of 0.
