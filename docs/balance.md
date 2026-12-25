# Balance design

The balance has three parts, each one in its own file:

| Part | File | Decides |
| --- | --- | --- |
| Ruleset | `src/data/ruleset.json` | How historical data becomes the values of units and weapons |
| Battle values | `src/data/battle.json` | Modifiers, distances and limits during a battle |
| Hand-written values | `game` in each entry | What cannot be calculated from history |

The numbers below are those of ruleset 0.10.0. The battle values, the effects of the terrain and the weights of the computer
are still drafts.

## Principles

- **History first.** Differences between vehicles come from sourced data, not from opinions. A formula applies the same
  criterion to every nation.
- **Nothing calculated is stored.** Changing a coefficient changes every unit at once, and no old value is left behind.
- **Exceptions are explained.** An override needs a reason and is shown in the unit. There is none at the moment.
- **Pinning comes first and casualties later.** Units lose organisation before hit points. Cover saves lives, but not organisation.
- **Position beats numbers.** The side of a heavy tank is a real target, and its front almost is not.

## What is calculated

| Value | Vehicles | Towed weapons | Infantry | Aircraft |
| --- | --- | --- | --- | --- |
| To hit | Calculated | Calculated | Calculated | Calculated |
| Armour | Calculated | Not used | Not used | From its plates, if known |
| Movement | From its speeds, if known | By hand | By hand | From its speeds, if known |
| Hit points and cost | Calculated | By hand | By hand | By hand |
| Resilience, recovery, morale | By hand | By hand | By hand | By hand |

`calculatedFields` (`src/domain/ruleset/calculated.ts`) has the exact rule. Penetration and damage belong to the weapons.

## Formulas

**Armour.** The thickness that a horizontal shot has to go through, where 0° is a vertical plate:

```text
armour = round(thickness / cos(slope) / 10 mm)
```

**Penetration.** The historical table, also corrected by the angle of its tests:

```text
base     = round(penetration at 24" / 10 mm) − 1        with 1" = 25 m, so 24" = 600 m
step     = inches that take 1 point away, from the slope of the table, rounded to multiples of 5
distance = base up to 24", and −1 for each step begun beyond it
```

The point subtracted (`reduction`) makes up for the margin of the hit and the die, which are added during the battle.
Without at least two rows in the table, penetration is written by hand.

**Movement.** Inches for each km/h: 0.45 at tactical pace, 0.8 at cruise and 1 at a dash. Road uses the road speed, open
country the cross-country speed, and rough ground half of the latter.

**Hit points.** One for every 8 tonnes, over a base of 4:

```text
hit points = min(12, 4 + floor(tonnes / 8))
```

**To hit.** What an attack has to reach. A larger target is easier:

| Target | To hit |
| --- | --- |
| Infantry | 8 |
| Aircraft | 7 |
| Vehicles up to 10 t, up to 35 t, heavier | 7, 6, 5 |
| Towed weapons up to 0.7 t, up to 3 t, heavier | 7, 6, 5 |

**Damage bonus.** By calibre: up to 30 mm 0, 60 mm 1, 80 mm 2, 105 mm 3, 130 mm 4, and 5 beyond. Shaped charges have 3.

**Cost of a vehicle.**

```text
cost = front armour × 1 + side armour × 0.5 + penetration × 1.25 + cruise across country × 0.2 + hit points × 1.5
```

Penetration is the best of its weapons, without counting scarce ammunition if it also has a usual one. The cost uses the
values in play, so an exception is also paid for.

### Two examples

| | Tiger I | T-34/76 (1942) |
| --- | --- | --- |
| Front | 100 mm at 9° → 10 | 45 mm at 60° → 9 |
| Side | 80 mm at 0° → 8 | 45 mm at 40° → 6 |
| Usual penetration | 11 | 6 |
| Cruise across country | 20 km/h → 16" | 40 km/h → 32" |
| Hit points | 56.9 t → 11 | 28.5 t → 7 |
| To hit | 5 | 6 |
| Cost | 10 + 4 + 13.75 + 3.2 + 16.5 = **47** | 9 + 3 + 7.5 + 6.4 + 10.5 = **36** |

## How a shot is resolved

### 1. To hit

Each shot is a D6 that needs `to hit − modifiers`. A 1 fails. A 6 is rolled again once and added, so a hard shot is unlikely but
possible: a 7 has a chance of 5/36. A 1 after the 6 adds nothing. The most is 12, and a shot that needs 13 is not allowed. What is left over is the **margin**, up to 3.

| Modifier | Value |
| --- | --- |
| Weapon (*ballistic*) and distance | Of each profile |
| Cover: light, heavy, fortified | −2, −4, −6 |
| Shooting after moving: tactical, cruise | −2, −4. After a dash it is not possible |
| Infantry in the open: machine guns with automatic fire, the rest | +5, +2 |
| Infantry that has dashed | +4. It does not add to the previous one: the higher counts |
| Organisation lost by who shoots, from 0 to 6 | 0, −1, −1, −2, −2, −3, −3 |
| Aiming, from higher ground, on watch | +2, +1, −2 |
| A vehicle that fires its main gun and weapons that share its crew in the same turn | −2 to all of them |

Automatic fire ignores up to 4 points of the cover of infantry and crews.

### 2. Effect on infantry and crews

- One D6 for each hit, plus the suppression of the weapon, against the resilience of the target. Failing loses 1 point of
  organisation, and a natural 1 loses 3.
- A natural 1 is also a casualty if the target had already lost 3 points of organisation or more. The points of the previous
  checks of the same shot count, so a heavy burst can still cause casualties to an intact squad. Nothing else is a casualty.
- In cover, each casualty can be saved with 3+ (light) or 2+ (heavy and fortified), one worse against explosives. There is no
  save at 8" or less.

So cover works twice: it is harder to be hit, and hits kill less. Organisation has no save, which is why fire at infantry in
cover pins it down instead of removing it.

### 3. Effect on vehicles

```text
excess = penetration + angle + margin + (D6 − 3) − armour
```

The angle takes 0 up to 15° from the perpendicular, 1 up to 30°, 2 up to 45° and 3 beyond.

- **Excess of 0 or less:** it does not go through. The target checks its resilience, or loses 1 point of organisation.
- **Excess over 0:** it goes through. `D6 + damage bonus + excess` gives the result:

| Total | Hit points | Organisation |
| --- | --- | --- |
| Up to 6, superficial | 1 | 1 |
| 7 to 10, normal | D3 + 1 | 2 |
| 11 or more, critical | D6 + 3 | 3 |

No result destroys a vehicle that still has hit points.

A target without armour, such as a gun, skips the penetration die. The die avoids duels that are either impossible or
automatic, and the excess rewards a good angle or a more powerful gun.

### 4. Afterwards

Organisation is recovered in the command phase with one die for every two points lost, rounded up, more easily near a command
unit. With one die for each point, most of it was recovered before it mattered. Units that lose half of their strength, all
their organisation or a friend nearby check their morale, and can end up fleeing.

## Reference duels

Mean turns that a tank needs to destroy another one that does nothing. The owner approved them, and `battle.test.ts` fails if
one moves more than 10 %:

| Shooter | Target | Distance | Side | Turns |
| --- | --- | --- | --- | --- |
| Panzer IV | T-34/76 | 24" | Front | 4.9 |
| T-34/76 | Panzer IV | 24" | Front | 14.4 |
| Tiger I | T-34/76 | 24" | Front | 3.1 |
| T-34/85 | Tiger I | 24" | Front | 5.4 |
| T-34/76 | Tiger I | 24" | Side | 17.3 |
| Panther G | T-34/85 | 48" | Front | 3.9 |

Hit points and organisation that an intact squad loses in one turn of fire at 24":

| Shooter | Target | In the open | Light cover | Heavy cover |
| --- | --- | --- | --- | --- |
| MG 42 team | Rifle squad | 0.76 / 5.18 | 0.02 / 1.76 | 0.01 / 1.64 |
| Grenadier squad | Rifle squad | 1.15 / 5.56 | 0.04 / 2.24 | 0.01 / 1.97 |
| Rifle squad | Grenadier squad | 0.50 / 4.24 | 0.01 / 1.27 | 0.00 / 0.94 |

What a tank does in one turn at 24", by what its crew fires (`src/domain/battle/crew.ts`), measured with 4,000 games. No test checks
them. Before this rule, all the weapons fired without a penalty:

| Shooter and target | Fire | In the open | Light cover | Heavy cover |
| --- | --- | --- | --- | --- |
| Tiger I, rifle squad | Main gun and free weapons | 1.77 / 5.95 | 0.06 / 3.12 | 0.03 / 3.06 |
| | Machine guns | 2.42 / 5.99 | 0.09 / 3.91 | 0.04 / 3.91 |
| | Everything, −2 | 0.87 / 5.41 | 0.02 / 1.77 | 0.01 / 1.65 |
| | Everything, with −1 | 1.20 / 5.74 | 0.06 / 3.10 | 0.03 / 2.99 |
| | Before | 2.73 / 6.00 | 0.12 / 4.08 | 0.06 / 4.03 |
| M4 Sherman, grenadier squad | Main gun and free weapons | 0.68 / 5.20 | 0.01 / 1.55 | 0.01 / 1.45 |
| | Machine guns | 0.99 / 5.60 | 0.02 / 1.81 | 0.01 / 1.81 |
| | Everything, −2 | 0.33 / 4.06 | 0.01 / 1.25 | 0.00 / 1.15 |
| | Everything, with −1 | 0.73 / 5.20 | 0.02 / 1.66 | 0.01 / 1.56 |
| | Before | 1.20 / 5.76 | 0.02 / 2.10 | 0.01 / 2.00 |

Mean turns that a PaK 40 lasts under fire at 24", in the open and with its recovery. They are measured, not approved, and no
test checks them:

| Shooter | Turns |
| --- | --- |
| T-34/76, armour-piercing | 3.7 |
| Rifle squad | 5.5 |
| MG 42 team | 7.6 |
| T-34/76, high explosive | Over 40 |

## Changing the balance

1. Try the coefficients in the balance lab (`/balance`). It shows every value that would change, and publishes nothing.
2. Edit `ruleset.json`, or replace it with the draft exported from the lab, and raise its `version`: lists made before show
   a notice.
3. Run `pnpm run report:balance HEAD` to list the values that differ from the last commit.
4. Run the tests. Review the diff of `catalogue-values.txt` before accepting it with `pnpm run test:run -u`.
5. If a reference duel changes, agree on the new value with the owner of the rules before changing the test.
6. If the change affects a battle, run `pnpm run report:opponent normal easy` to check that the computer still plays well.

The values of `battle.json` are also in the rulebook and in the wiki. `tests/data/battle-rules.test.ts` compares them with the
rulebook: change all of them together.

## Known limits

- The cost does not count machine guns, turret, optics, rate of fire or crew. Tanks with heavy armour may be too cheap.
- Infantry and towed weapons depend on the judgement of the owner, without a formula that compares them with vehicles.
- High explosive almost never puts a gun out of action: few checks in each shot, and its crew recovers between them.
- The reference duels do not include movement, cover or the answer of the target.
- Aircraft, medics, mortars and artillery do not take part in battles yet.
