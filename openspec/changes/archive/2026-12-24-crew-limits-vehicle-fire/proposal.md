## Why

A vehicle fires its main gun and all its machine guns every turn at no cost, although the gunner of the main gun also fires the coaxial one. Open rolls can also go on without end, with steps of extra dice that almost never change anything.

The owner wants a vehicle to choose between its main gun and the weapons that share its crew, or fire everything worse, and no more than two dice for each shot.

## What Changes

**Weapons of vehicles.** Only for vehicles with a main gun, which is any weapon that is not a machine gun.

| What it fires in its turn | Modifier to hit |
| --- | --- |
| The main gun, and the weapons with their own gunner | None |
| Its machine guns, all of them, without the main gun | None |
| Everything | -2 to every weapon, also to those with their own gunner |

- New keyword of the weapons of a unit: `own-gunner`. It is given to every machine gun of a vehicle with a main gun, except the coaxial ones.
- New keyword `rear-turret`: a machine gun in the rear of the turret. When it fires in the same turn as another weapon of the turret, its target has to be behind the turret.
- The list of weapons marks those that fire without a penalty with the main gun, and warns of the -2 before shooting. The dialog of the dice and the log show it as one more modifier.
- The computer chooses the best of the three ways of firing.
- A unit on watch still answers with one weapon, without this penalty.

**Open rolls.** A 6 is rolled again only once, and the second die is final.

- A 6 followed by a 1 is a 6. A 7 or an 8 needs a 6 and then 2 or more, a 9 needs 3 or more, and so on up to 12.
- A shot that needs 13 or more is not possible, and the application says so. Until now it had a chance of 2.3 % or less.
- Up to 12 the chances do not change. The 1 no longer adds to the margin of a hit.

**Data.** WikiTanks gives other mounts than those of the catalogue. They are corrected:

| Unit | Now | WikiTanks |
| --- | --- | --- |
| Tiger II | Coaxial and two in the turret | Coaxial, hull and roof. None in the rear of the turret |
| IS-1, IS-2 | Coaxial and hull | Coaxial and rear of the turret |
| KV-1 (1941) | Coaxial, hull and turret | The same, and the one of the turret is in its rear |

## Capabilities

### Modified Capabilities

- `battle-rules`: open rolls, modifiers to hit, and the weapons that a vehicle fires in a turn.
- `battle-play`: marks and warnings in the list of weapons, and steps of the dice.

## Impact

Schema of the weapons of a unit, 60 or so vehicles, `battle.json`, `fire.ts`, `orders.ts`, `aims.ts`, `dice.ts`, the computer, the list of weapons, the dialog of the dice, the profiles of the catalogue, both languages, the rulebook, the wiki, `docs`
and the tests. Saved battles go to version 10. Costs do not change.
