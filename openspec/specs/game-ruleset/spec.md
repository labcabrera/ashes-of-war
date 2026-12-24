# game-ruleset Specification

## Purpose
Defines how game values are obtained from historical data, a single set of balance coefficients and explicit
exceptions, so the balance can change during playtesting without losing historical coherence.

## Requirements

### Requirement: Coefficients live in one versioned ruleset
All coefficients used to calculate game values SHALL be defined in a single ruleset with a version. Changing
a coefficient MUST update every affected unit and weapon without editing their entries.

#### Scenario: Changing the speed scale
- **WHEN** the tactical speed coefficient of the ruleset is changed
- **THEN** the tactical movement of every unit with historical speeds changes and no catalogue entry is modified

### Requirement: Movement follows historical speeds
Road movement SHALL be calculated from the historical road speed, and cross-country and rough movement from
the historical off-road speed. Entries without historical speeds use hand-written movement.

#### Scenario: Vehicle with poor off-road speed
- **WHEN** two vehicles share the same road speed and one has a lower off-road speed
- **THEN** both have the same road movement and that vehicle has lower cross-country movement

### Requirement: Armour follows thickness and slope
The armour value of each facing SHALL be calculated from its historical thickness and inclination.

#### Scenario: Sherman frontal armour
- **WHEN** a plate of 51 mm at 56 degrees is converted with a scale of 10 mm per point
- **THEN** its armour value is 9

### Requirement: Penetration decreases with distance
For ammunition with a historical penetration table, the penetration profile SHALL be calculated from it as a
base value and a reduction by distance. Tables measured against inclined plates MUST be converted to
the vertical equivalent, so they are comparable with armour values.
The base value SHALL be reduced by the points that the ruleset sets, since the margin of the hit and the die are added to it in the game, and MUST NOT be below 0.

#### Scenario: Shot beyond the base distance
- **WHEN** a weapon has a penetration profile of 10 24/20/-1 and the target is 30 inches away
- **THEN** its penetration at that distance is 9

#### Scenario: Ammunition without a table
- **WHEN** ammunition has no historical penetration table
- **THEN** its hand-written penetration is used and is marked as having no historical basis

#### Scenario: Gun of the Tiger I
- **WHEN** a table gives 108 mm at 600 metres against a plate at 30 degrees, and the reduction is 1
- **THEN** its base penetration is 11, one less than the 12 points of 125 mm

#### Scenario: Ruleset from before the reduction
- **WHEN** a draft of the ruleset without the reduction is opened
- **THEN** it is read with a reduction of 0

### Requirement: Hitting combines weapon and target
Each weapon profile SHALL have a ballistic bonus and each unit a to-hit value. A shot hits when the roll plus
the ballistic bonus and modifiers equals or exceeds the target's to-hit value.

#### Scenario: Large and small targets
- **WHEN** the same weapon fires under the same conditions at a heavy tank and at an infantry squad
- **THEN** the heavy tank has the lower to-hit value and is easier to hit

#### Scenario: Existing odds against infantry are kept
- **WHEN** a weapon that needed 4 or more to hit infantry in the open with the earlier to-hit shoots at it with the new one
- **THEN** it still needs 4 or more, since the bonus for being in the open has gone up as much as the to-hit

#### Scenario: Rifle against infantry without modifiers
- **WHEN** a rifle with a ballistic of +2 shoots at infantry and nothing else is added
- **THEN** it needs a 6 to hit

### Requirement: Vehicle hit points and cost are calculated
Vehicle hit points SHALL be calculated from combat weight, and vehicle cost from the calculated
combat values, using ruleset coefficients.

#### Scenario: Light and heavy vehicles
- **WHEN** hit points are calculated for a 5-tonne armoured car and a 57-tonne tank
- **THEN** the tank has more hit points

### Requirement: Exceptions are explicit
An entry SHALL be able to replace a calculated value with a hand-written one only by stating a reason. The
calculated value MUST remain available for comparison.

#### Scenario: Exception without a reason
- **WHEN** an entry replaces its calculated cost without a reason
- **THEN** validation fails and names the entry

#### Scenario: Consulting an exception
- **WHEN** a user opens the profile of a unit with an exception
- **THEN** the profile shows the value in use, the calculated value and the reason

### Requirement: Balance changes can be reviewed
The project SHALL provide a command that lists every game value that differs between a previous revision and
the working copy.

#### Scenario: Reviewing a coefficient change
- **WHEN** a coefficient has changed since the given revision
- **THEN** the report lists each affected entry and field with its previous and new value

### Requirement: Weapon damage follows the calibre
The damage bonus of a heavy or artillery weapon SHALL be calculated from its historical calibre with the bands of the
ruleset. Shaped charges MUST use a single value, whatever their calibre. The profile of a weapon MUST show its damage.

#### Scenario: Gun of a Panzer IV
- **WHEN** the damage of a 75 mm gun is calculated
- **THEN** it is +2

#### Scenario: Shaped charge
- **WHEN** the damage of a Panzerfaust of 149 mm is calculated
- **THEN** it is +3, the value of shaped charges, and not that of its calibre

### Requirement: To-hit depends on the type and the weight
The to-hit of a unit SHALL be calculated from its type and its combat weight, with bands of the ruleset: 8 for infantry; 7, 6 or 5 for towed weapons up to 0.7 tonnes, up to 3 tonnes and heavier; and 7, 6 or 5 for
vehicles up to 10 tonnes, up to 35 tonnes and heavier. Aircraft have a 7.

#### Scenario: Squad and anti-tank gun
- **WHEN** a user compares a rifle squad with a 7.5 cm PaK 40
- **THEN** the squad has an 8 and the gun a 6

#### Scenario: Light and heavy guns
- **WHEN** a user looks at a 3.7 cm PaK 36 of 0.3 tonnes and at an 8.8 cm PaK 43 of 3.65 tonnes
- **THEN** the first has a 7 and the second a 5

#### Scenario: Versions of the same tank
- **WHEN** a user compares the T-34/76 of 1942 with that of 1943 and with a T-34-85
- **THEN** the three have a 6
