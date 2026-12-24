## MODIFIED Requirements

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

### Requirement: To-hit depends on the type and the weight
The to-hit of a unit SHALL be calculated from its type and its combat weight, with bands of the ruleset: 8 for infantry; 6, 5 or 4 for towed weapons up to 0.7 tonnes, up to 3 tonnes and heavier; and 7, 6 or 5 for
vehicles up to 10 tonnes, up to 35 tonnes and heavier. Aircraft have a 7.

#### Scenario: Squad and anti-tank gun
- **WHEN** a user compares a rifle squad with a 7.5 cm PaK 40
- **THEN** the squad has an 8 and the gun a 5

#### Scenario: Light and heavy guns
- **WHEN** a user looks at a 3.7 cm PaK 36 of 0.3 tonnes and at an 8.8 cm PaK 43 of 3.65 tonnes
- **THEN** the first has a 6 and the second a 4

#### Scenario: Versions of the same tank
- **WHEN** a user compares the T-34/76 of 1942 with that of 1943 and with a T-34-85
- **THEN** the three have a 6
