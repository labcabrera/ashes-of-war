# Add the American rifle company

## Why

The United States only has a tank company. Its rifle squads and its new company command can only be used in free companies.

## What Changes

### Company `united-states-rifle-company` ("Rifle Company", draft)

| Place | Number | Accepts | Real company of February 1944 |
|---|---|---|---|
| Company headquarters | 1 | role `command` | 1 |
| Rifle platoons | 2 to 3 | group | 3 |
| Rifle squads in each platoon | 2 to 3 | role `rifle` | 3 |
| Light machine gun | 0 to 2 | role `machine-gun` | 2 |
| Mortar | 0 to 3 | role `mortar` | 3 of 60 mm |
| Bazooka team | 0 to 2 | role `anti-tank` | launchers without their own crew |
| Anti-tank gun or tank destroyer | 0 to 1 | those types | of the battalion or higher |
| Artillery | 0 to 1 | type `towed-artillery` | of the division |

Sources: [battleorder.org](https://www.battleorder.org/post/usa-rifleco-1944) and [bayonetstrength.uk](https://bayonetstrength.uk/USArmy/USInfBn/Org%20of%20the%20US%20Inf%20Bn%201940-45.pdf).

### Two new units, and a weapon, that these places need

Real composition: machine gun squad of 5 (leader, gunner, assistant, 2 ammunition bearers) and mortar squad of 5 (the same). Sources: the same as the company.

**Without a medic.** The medical detachment of the regiment sent aid men to the companies, but no number for a rifle company has been found, and the catalogue needs one. The company has no place for it until there is a source.

**Values of the game (approved by the owner on 2026-12-24).** All with resilience 3, recover 4, morale 4, 3 hit points, 1 base and the movement of the other teams (6 / 12 / 19 in open ground):

| | Machine gun | Mortar |
|---|---|---|
| Id | `united-states-light-mg-team` | `united-states-light-mortar-team` |
| Name | M1919 Light MG Team | 60 mm Mortar Team |
| Short name | M1919 | 60 mm Mortar |
| Members | 5 | 5 |
| Weapons | 1 Browning M1919A4, 4 M1 Garand | 1 M2 60 mm mortar, 4 M1 Garand |
| Keywords | none | `indirect-fire` |
| Cost | 12 | 10 |
| Logistics | 5 | 4 |
| Comparable units | MG42 13, Maxim 11 | 5 cm 10, 82 mm 11 |

| Mortar, HE | Shots | Ballistic | Range | Penetration | Suppression | Characteristics |
|---|---|---|---|---|---|---|
| German 5 cm (now) | 2 | +2 | 25/13/-2 | 2 | -2 | `area-4`, `indirect` |
| **American 60 mm M2** | 2 | +2 | 30/15/-2 | 2 | -2 | `area-6`, `indirect` |
| Soviet 82 mm (now) | 2 | +2 | 35/18/-2 | 3 | -3 | `area-8`, `indirect` |

Mortars can be in a list, but do not take part in battles yet.

Out of scope: the medic, the heavy weapons company (M1917 machine guns and 81 mm mortars), the M1 carbine, and an armoured infantry company.

## Capabilities

### Modified Capabilities

- `company-catalogue`: the United States has an infantry company.

## Impact

- `src/data/companies/united-states`, `src/data/infantry/united-states`, `src/data/weapons/united-states`, texts in both languages, images and `tests/fixtures`.
