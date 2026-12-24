## Context

The engine resolves weapons one by one, and the screen already knows every target before the first shot (`aims.ts`). The penalty applies to the first weapon too, so it has to be known before it is fired.

Chance to hit up to 12 is the same with one repeated 6 as with any number of them. Beyond it: 13 and 14 go from 2.3 % to 0, 15 from 1.9 %, 16 from 1.4 %.

## Goals / Non-Goals

**Goals:** a real choice of what a vehicle fires, seen before shooting, and at most two dice for a shot.

**Non-Goals:** crew casualties, reloading, infantry and towed weapons, or changing costs.

## Decisions

- **The order declares it.** `shoot` gets `isFull`. The unit keeps in `fire` what it does in the turn: `main`, `crew` or `full`. Weapons with their own gunner do not decide it. After `main` the coaxial weapon is refused, after `crew` the main gun, both with a reason.
- **`full` only before the first shot of the turn.** Otherwise a weapon could fire without the penalty and the rest be declared later.
- **The screen decides it from the targets.** If the main gun and a weapon without its own gunner have a target, everything is fired with -2. Taking one target away takes the penalty away.
- **The main gun is any weapon that is not a machine gun** (`isMachineGun`), so no field has to be kept for it. Vehicles with only machine guns have no penalty.
- **Keywords belong to the weapon of the unit**, not to the weapon: the same MG 34 is coaxial or in the hull.
- **Behind the turret** is an angle of 135 degrees or more between both targets, seen from the vehicle. The first weapon of the turret that fires decides where it points, kept in `turret`. A rear weapon that fires alone has no limit: the turret turns.
- **A second round of extra dice remains in one case.** The extra shot of sustained fire is rolled with the repeated sixes, and if it gives a 6 it is rolled once more. Each shot still has two dice at most.
- **Version 10.** `fire` and `turret` are optional and last one turn. A battle saved in the middle of a turn goes on without them: what it has fired until then does not limit it. The saved plan of `add-computer-opponent` goes to version 11.

## Risks

- **-2 is a high price.** A Tiger I hits an intact squad in the open with 3+ with each machine gun, and with 5+ if it fires everything: two machine guns with -2 hit as much as one without. As the one of the hull is free, firing everything will seldom be worth it. The value is in `battle.json`, and -1 would make the choice closer. Measured in task 4.2.
- The usual turn of a tank loses the coaxial machine gun, so infantry will last longer.
- Precise fire at entrenched infantry from far away becomes impossible instead of unlikely.
