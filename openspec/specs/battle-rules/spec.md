# battle-rules Specification

## Purpose
Defines how a battle is resolved: movement, sight, fire, damage, organisation, morale and actions, with the same rules that
the rulebook explains.

## Requirements

### Requirement: The rules of a battle can be adjusted in one place
The modifiers, distances and limits of a battle SHALL be defined in a single data file marked as draft, checked by a schema.
The rulebook MUST give the same values.

#### Scenario: Changing heavy cover
- **WHEN** the owner changes the modifier of heavy cover in the file
- **THEN** every battle uses the new value, and no code changes

### Requirement: Turns have four phases
Each player SHALL play a whole turn, alternating, with the phases command, movement, actions and combat in that order. The
battle ends after the turns chosen for each player.

#### Scenario: End of a turn
- **WHEN** a player ends their combat phase
- **THEN** the turn of the other player starts with its command phase

#### Scenario: Last turn
- **WHEN** the second player ends the combat phase of their last turn
- **THEN** the battle ends and its result is shown

### Requirement: Movement depends on pace and terrain
A unit SHALL move up to the value of its profile for the chosen pace, and each stretch MUST use the part that corresponds to its
terrain. Units MUST NOT enter impassable ground, leave the table, cross enemies or end over another unit. A vehicle that did not move in
its last turn MUST NOT dash.

#### Scenario: From open ground into a wood
- **WHEN** a unit that moves 8 inches in open ground and 4 in rough ground crosses 4 inches of open ground and enters a wood
- **THEN** it can advance 2 more inches

#### Scenario: River
- **WHEN** a path crosses a river outside a bridge
- **THEN** the unit stops before the river

### Requirement: Pace affects fire
Moving at tactical or cruise pace SHALL subtract 2 or 4 from the rolls to hit of that turn, and a unit that dashes MUST NOT shoot.
Infantry that dashes loses one point of organisation, and is hit with +4 until its next turn, unless a higher bonus for being in the open applies.

#### Scenario: Tank that advances and fires
- **WHEN** a tank moves at tactical pace and shoots in the same turn
- **THEN** its roll to hit has a -2

### Requirement: Sight is needed to shoot
Direct fire SHALL need a line between the centres of both units that no element blocking sight cuts, except the ones that contain
one of them. Weapons in the hull and towed guns MUST only shoot at targets in their front arc of 90 degrees.

#### Scenario: Behind a building
- **WHEN** a building lies on the line between two units, and neither is in it
- **THEN** they cannot shoot at each other

#### Scenario: At the edge of a wood
- **WHEN** a unit inside a wood shoots at one in the open
- **THEN** that wood does not block the shot

### Requirement: Cover protects the target
A target SHALL have the best cover among the elements that contain it and those that the line crosses 2 inches or less from it: -2 for
light, -4 for heavy and -6 for fortified.

#### Scenario: Behind a wall
- **WHEN** the line crosses a wall 1 inch away from the target
- **THEN** the roll to hit has a -2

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

### Requirement: Modifiers to hit
The modifiers SHALL be distance, cover, pace, lost organisation (-1 for 1 or 2 points, -2 for 3 or 4, -3 for 5 or 6), an exposed target, infantry in the open, a raised
position (+1) and aiming. Each weapon MUST shoot only once in a turn, with one profile.

#### Scenario: Disorganised shooter
- **WHEN** a unit with 3 points of organisation lost shoots
- **THEN** its rolls to hit have a -2

### Requirement: Armour is penetrated with distance, angle and margin
A heavy hit SHALL penetrate when the penetration at that distance, minus the reduction for the angle, plus the margin of the hit, plus a D6 - 3, exceeds the armour
of the side it reaches. The margin MUST add 3 at most, and the die MUST NOT be rolled again with a 6. A target without armour MUST be penetrated without rolling. A hit that does not penetrate causes a resilience check that can cost one point of organisation.
Light weapons MUST NOT penetrate armour, and take one hit point from a vehicle without it.

#### Scenario: T-34/76 against the front of a Tiger I
- **WHEN** a T-34/76 of 1942, with penetration 6, hits the front of a Tiger I, with armour 10, at 24 inches with a margin of 3
- **THEN** it penetrates with 5 or more on the die

#### Scenario: Armour out of reach
- **WHEN** the same gun hits the front of a Panther G, with armour 14, with the best possible rolls
- **THEN** it does not penetrate

#### Scenario: The same shot from the side
- **WHEN** it hits the side of a Tiger I, with armour 8, with a margin of 2 and no reduction for the angle
- **THEN** it penetrates with 4 or more on the die

#### Scenario: Truck
- **WHEN** armour-piercing ammunition hits a vehicle without armour
- **THEN** it penetrates, and the damage is rolled without a die of penetration

### Requirement: Damage takes hit points from vehicles
A penetration SHALL add a D6, the damage of the weapon and what exceeds the armour. Up to 6 takes 1 hit point and 1 point of organisation; from 7 to 10, a D3 plus 1 hit points and 2 points of organisation;
and more than 10, a D6 plus 3 hit points and 3 points of organisation. No result MUST destroy a vehicle that still has hit points. A destroyed vehicle MUST stay on the table as rough ground with light cover.

#### Scenario: Normal damage
- **WHEN** a penetration adds up to 8
- **THEN** the vehicle loses a D3 plus 1 hit points and two points of organisation

#### Scenario: Superficial damage
- **WHEN** a penetration adds up to 5
- **THEN** the vehicle loses one hit point and one point of organisation, without rolling

#### Scenario: Critical damage
- **WHEN** a penetration adds up to 11 on an intact Tiger I, with 11 hit points, and the die gives a 6
- **THEN** it loses 9 hit points and three points of organisation, and is not destroyed

### Requirement: Infantry is worn down before it is destroyed
Each hit on infantry or on the crew of a gun SHALL cause one check: a D6 with the suppression of the weapon against its resilience. Failing costs one
point of organisation, or three with a natural 1. A natural 1 also causes a casualty when the unit had already lost 3 points or more before that check, counting those of the previous checks of the same shot. No other result MUST cause a casualty. A casualty takes one hit point from infantry, unless cover saves it. The hit points of infantry are those of its
profile for each base.

#### Scenario: Suppressed without casualties
- **WHEN** a squad with resilience 3+ takes a hit without suppression and rolls a 2
- **THEN** it loses one point of organisation and no hit points

#### Scenario: Natural 1
- **WHEN** a squad in the open with all its organisation rolls a 1 in a check
- **THEN** it loses three points of organisation and no hit points

#### Scenario: Natural 1 on a disorganised squad
- **WHEN** a squad in the open with 3 points of organisation lost rolls a 1 in a check
- **THEN** it has 6 points lost and one hit point less

#### Scenario: Two in the same shot
- **WHEN** an untouched squad in the open rolls two natural 1 in the checks of one shot
- **THEN** only the second one causes a casualty

#### Scenario: Nothing left to lose
- **WHEN** a squad with 6 points of organisation lost fails a check with a 2
- **THEN** nothing else happens

#### Scenario: Weakened squad
- **WHEN** a squad has half of its hit points or less
- **THEN** half of its individual weapons shoot, rounded up, and its machine guns still shoot

### Requirement: High explosive causes several hits
A direct hit with area X SHALL count as X/2 hits, rounded up, on infantry or the crew of a gun, and only on the target.

#### Scenario: Shell of a Panther
- **WHEN** a high explosive shell with area 4 hits a squad
- **THEN** the squad makes 2 checks with the suppression of the shell

### Requirement: Guns are lost with their crew
A towed gun SHALL be out of action with as many casualties as its threshold. A hit with armour-piercing ammunition on it MUST follow the damage of vehicles.

#### Scenario: Crew under fire
- **WHEN** the crew of a gun with a threshold of 3 has its third casualty
- **THEN** the gun is out of action and its cost counts for the enemy

### Requirement: Organisation is recovered in the command phase
Lost organisation SHALL go from 0 to 6. In its command phase a unit rolls a D6 for every two lost points, rounded up, and recovers a point for each of those that reach its recover value, but MUST NOT go
below its lost hit points in infantry. A unit with 6 points lost MUST NOT shoot or move closer to an enemy in sight.

#### Scenario: Squad with casualties
- **WHEN** a squad with 3 hit points and 4 points of organisation lost recovers organisation with the best rolls
- **THEN** it still has 3 points lost

#### Scenario: Pinned squad
- **WHEN** a squad has lost 6 points of organisation without casualties
- **THEN** it rolls three dice, and has at least 3 points lost after its command phase

#### Scenario: Squad in command
- **WHEN** a squad that recovers with 3+ is 24 inches from the HQ of its company, which has a radio
- **THEN** each of its dice recovers a point with 2 or more

#### Scenario: Shaken command
- **WHEN** the only HQ near a squad fails its morale in the same command phase
- **THEN** the squad recovers without the bonus

#### Scenario: Tank beside a command of infantry
- **WHEN** a tank recovers organisation next to a friendly HQ of infantry
- **THEN** it recovers with the value of its profile

### Requirement: Morale decides whether a unit keeps fighting
At the start of its command phase, a unit SHALL roll a D6 against its morale, once, if it has half of its hit points or less and lost some since its last command phase, if
it has 6 points of organisation lost, or if a friendly unit was destroyed or fled within 8 inches since then. Failing leaves it shaken: that turn it MUST NOT shoot
or move closer to an enemy in sight. A shaken unit that fails again flees, and counts as destroyed. In any other case it stops being shaken.

#### Scenario: Losing the will to fight
- **WHEN** a shaken unit must check its morale again and fails
- **THEN** it leaves the table and its cost counts for the enemy

#### Scenario: Disorganised but determined
- **WHEN** a unit with 6 points of organisation lost passes its check
- **THEN** it stays on the table without being shaken, but cannot shoot until it recovers organisation

### Requirement: A unit can act instead of shooting
In the action phase a unit SHALL be able to do one action, and then it MUST NOT shoot in that turn:

- Aim: +2 to hit in its next turn if neither it nor its target has moved.
- Watch: without having moved, one shooting with -2 during the enemy turn, at an enemy that moves or shoots in its sight.
- Dig in: only infantry that has not moved; its cover improves one level, up to heavy, until it moves.
- Reorganise: repeats the failed recovery rolls of that turn.

#### Scenario: Tank crossing a street
- **WHEN** an enemy tank crosses the sight of a unit on watch
- **THEN** its player can shoot at it at a point of its path where it was in sight, before it goes on

### Requirement: Special rules of weapons have an effect
Weapons with limited ammunition SHALL shoot that many times in the battle. Those with sustained fire shoot once more with a natural 5 or 6 in the first shot. A machine
gun with reliability X rolls a check for each natural 1, and with two failures MUST NOT shoot in its next turn. The rest have no effect yet, and the application MUST say so.

#### Scenario: Single-shot weapon
- **WHEN** a Panzerfaust has been fired
- **THEN** it cannot be fired again in that battle

### Requirement: Infantry in the open is easy to hit
Infantry without any cover SHALL be hit with +2, or with +5 by the automatic fire of a machine gun. Digging in counts as cover. Only the highest bonus among these and the one for dashing MUST apply.
Automatic fire is that of a light weapon in a profile with negative suppression. Crews of guns and vehicles MUST NOT get these bonuses.

#### Scenario: Machine gun against a squad in the open
- **WHEN** an MG 34/42 shoots with high cadence at a squad in the open at 24 inches
- **THEN** each shot needs 5 or more

#### Scenario: Single shots of a machine gun
- **WHEN** a machine gun shoots with its precision profile at infantry in the open
- **THEN** the bonus is +2

#### Scenario: Submachine guns
- **WHEN** a squad with submachine guns shoots at infantry in the open
- **THEN** the bonus is +2

#### Scenario: Dashing across the open
- **WHEN** infantry that has dashed is in the open
- **THEN** rifles have +4 against it and the automatic fire of machine guns has +5

### Requirement: Cover saves from casualties
Each casualty of infantry or of the crew of a gun in cover SHALL be avoided with a D6: 3 or more in light cover, 2 or more in heavy or fortified cover. High explosive MUST make it 1 point harder.
At 8 inches or less from the shooter there MUST NOT be a save. The organisation lost in the check is lost anyway.

#### Scenario: Saved by a wood
- **WHEN** a squad in light cover with 3 points of organisation lost rolls a 1 in a check and a 3 in its save, against rifles at 24 inches
- **THEN** it loses three points of organisation and no hit points

#### Scenario: Shell on a ruin
- **WHEN** a high explosive shell causes a casualty to a squad in heavy cover
- **THEN** the squad needs 3 or more to avoid it

#### Scenario: Close fire
- **WHEN** a squad in heavy cover is shot at from 6 inches
- **THEN** its casualties cannot be avoided

### Requirement: Automatic fire reaches into cover
Automatic fire SHALL ignore up to 4 points of the modifier for cover against infantry and crews of guns: all of it in light and heavy cover, and leaving -2 in fortified cover. The save MUST NOT change for it.

#### Scenario: Machine gun against a ruin
- **WHEN** a machine gun shoots with its support profile at a squad in heavy cover
- **THEN** its roll to hit has no modifier for cover, and the squad has its save of 2 or more

#### Scenario: Rifles against the same ruin
- **WHEN** a rifle shoots at that squad
- **THEN** its roll to hit has a -4

### Requirement: Guns are easier to hit than infantry in the same cover
In the same cover, a towed weapon SHALL be easier to hit than infantry. In the open the bonus of machine guns against infantry can be higher than this difference.

#### Scenario: Rifles against a wood
- **WHEN** a rifle shoots without modifiers for distance at a squad and at a PaK 40, both in light cover
- **THEN** it needs an 8 for the squad and a 5 for the gun

#### Scenario: Machine gun against a ruin
- **WHEN** a machine gun shoots with its support profile at a squad and at a PaK 40, both in heavy cover
- **THEN** it needs an 8 for the squad and a 5 for the gun

### Requirement: Organisation is counted by what is lost
The rulebook and the application SHALL count organisation by the points lost, from 0 to 6, and never by those that are left. The rulebook MUST explain how to do it with counters: one for each point lost and, in infantry, one of another colour for each casualty,
which counts as a point lost and is never recovered. Recovering MUST roll one die for every two points lost, rounded up, casualties included. Counting this way MUST NOT change any result.

#### Scenario: Check failed with a natural 1
- **WHEN** a squad without cover that has lost 3 points fails a check with a 1
- **THEN** it takes two counters of organisation and one of casualty: 6 points lost and one hit point less

#### Scenario: Casualty with 6 points lost
- **WHEN** a squad with 6 points lost, not all of them casualties, has another casualty
- **THEN** a counter of organisation is changed for one of casualty, and it still has 6 points lost

#### Scenario: Dice to recover
- **WHEN** a squad with four counters of organisation and one of casualty recovers
- **THEN** it rolls three dice, and can remove three counters at most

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

### Requirement: Objectives are controlled with more units
A side SHALL control an objective when it has more units on the table within 6 inches of it, between centres, than the rival. Each unit counts as one, and shaken units MUST NOT count. With the same number of units, nobody controls it.

#### Scenario: More units
- **WHEN** a side has two units within 6 inches of an objective and the rival has one
- **THEN** the first side controls it

#### Scenario: Shaken unit
- **WHEN** each side has two units within 6 inches of an objective, and one of them is shaken
- **THEN** the side without shaken units controls it

#### Scenario: Same number
- **WHEN** both sides have one unit within 6 inches of an objective
- **THEN** nobody controls it

### Requirement: Objectives give points
In its own turn a side SHALL score, for each objective, 10 points if it controls it when its command phase starts, before checking morale; 3 points if it controls it when its turn ends; and 5 points when its turn ends if the rival controlled it when that turn started and no longer does. The last two add up. The range and the points MUST be in the data file of the rules, and the rulebook MUST give the same values.

#### Scenario: Holding an objective
- **WHEN** a side controls an objective at the end of its turn, and still does when its next command phase starts
- **THEN** it scores 3 points, and then 10 more

#### Scenario: Taking it from the rival
- **WHEN** the rival controls an objective at the start of a turn, and the side that plays controls it at the end
- **THEN** it scores 8 points

#### Scenario: Disputing it
- **WHEN** the rival controls an objective at the start of a turn, and both sides have the same units within its range at the end
- **THEN** the side that plays scores 5 points

#### Scenario: Turn of the rival
- **WHEN** a side controls an objective when the turn of the rival ends
- **THEN** it scores nothing at that moment

### Requirement: Destroyed units give points
When a unit is destroyed or flees, the rival SHALL score 1, 2 or 3 points at once, by the cost of the unit: low, medium or high. The limits of cost MUST be in the data file of the rules, and the rulebook MUST give them.

#### Scenario: Infantry squad
- **WHEN** a squad of 10 points of cost is destroyed
- **THEN** the rival scores 1 point

#### Scenario: Heavy tank that flees
- **WHEN** a Tiger I flees after checking its morale
- **THEN** the rival scores 3 points

### Requirement: The battle is played to its last turn
Each side SHALL play the number of turns chosen in the preparation, and the one with more points at the end wins. The same points are a draw. A side without units MUST NOT end the battle: its turns are passed over and the other one goes on. The battle ends at once only if neither side has units, or a side concedes.

#### Scenario: Fewer losses but fewer points
- **WHEN** the last turn ends with 45 points for a side and 60 for the other, which has lost more cost
- **THEN** the side with 60 points wins

#### Scenario: Rival without units
- **WHEN** a side loses its last unit in the third turn of six
- **THEN** the other one plays its remaining turns, scoring for the objectives that it controls

### Requirement: Units in command recover better
Units in command SHALL add 1 to each recovery die of their command phase, and a 1 MUST always fail. A unit is in command when another friendly unit with the HQ ability is on the table at its distance or less, between centres, without being shaken nor having lost 6 points.
An HQ that is a vehicle helps vehicles, and any other helps infantry and towed weapons. Several MUST NOT add up, and the dice of the action Reorganise MUST NOT have this bonus.

#### Scenario: Command tank
- **WHEN** a tank recovers organisation near the command tank of a company
- **THEN** it has the bonus

### Requirement: HQ is an ability of a place
A unit SHALL have the HQ ability only by its place in its company when the battle starts, and never by its profile. Its distance is 12 inches, or 24 for the HQ of a company whose unit has a radio.

#### Scenario: Free list
- **WHEN** a unit of the HQ kind fights in a free list
- **THEN** it does not have others in command

#### Scenario: HQ of a section with a radio
- **WHEN** a unit with a radio is the HQ of a section
- **THEN** its distance is 12 inches
