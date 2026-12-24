## MODIFIED Requirements

### Requirement: Hitting uses an open roll
A shot SHALL hit when a D6, plus the ballistic value and the modifiers, equals or exceeds the to-hit of the target. A first die of 6 is rolled again once and added, and the second die MUST NOT be rolled again.
A 1 after a 6 adds nothing: the total is 6. A 1 on the first die always misses. A shot that needs 13 or more on the dice MUST be refused.

#### Scenario: A 7 is needed
- **WHEN** a shot needs a 7 and its first die is a 6
- **THEN** the next die needs 2 or more, and with a 1 the shot misses

#### Scenario: The 6 was enough
- **WHEN** a shot needs a 5, and rolls a 6 and then a 1
- **THEN** it hits with a margin of 1

#### Scenario: Two sixes
- **WHEN** a shot rolls a 6 and then another 6
- **THEN** its total is 12 and no more dice are rolled for it

#### Scenario: Out of reach
- **WHEN** a shot needs a 13
- **THEN** it cannot be made, and the reason is given

## ADDED Requirements

### Requirement: The crew limits what a vehicle fires
In a turn, a vehicle with a main gun SHALL fire without a penalty either its main gun with the weapons that have the keyword `own-gunner`, or all its machine guns. If it fires its main gun and a machine gun without that keyword, every weapon that it fires in the turn MUST have a -2 to hit.
This MUST be declared before its first shot. Vehicles without a main gun, other units and the answer of a unit on watch MUST NOT have this penalty.

#### Scenario: Main gun and hull
- **WHEN** a Tiger I fires its main gun and its hull machine gun
- **THEN** neither has a penalty

#### Scenario: Machine guns
- **WHEN** a Tiger I fires its coaxial and its hull machine guns, and not its main gun
- **THEN** neither has a penalty, and the main gun cannot fire in the turn

#### Scenario: Everything
- **WHEN** a Tiger I fires its main gun and all its machine guns
- **THEN** each of them has a -2, also the one of the hull

#### Scenario: Too late
- **WHEN** a Tiger I has fired its main gun without the penalty
- **THEN** its coaxial machine gun cannot fire in the turn

### Requirement: Weapons in the rear of the turret point behind it
A weapon with the keyword `rear-turret` SHALL only fire in the same turn as another weapon of the turret when its target is at 135 degrees or more from the other target, seen from the vehicle. Without another weapon of the turret, it MUST be able to fire in any direction.

#### Scenario: Surrounded
- **WHEN** a KV-1 has fired its main gun at a tank in front of it and there is a squad behind it
- **THEN** its rear machine gun can fire at the squad and not at the tank
