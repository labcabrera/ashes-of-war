# Spec Delta

## ADDED Requirements

### Requirement: WikiTanks prevails for the material it covers
For armoured vehicles, anti-tank guns and aircraft, historical values SHALL be those of WikiTanks whenever it gives
them. Another source MAY be used only for values it does not give, and the entry MUST name that source.

#### Scenario: Sources disagree
- **WHEN** WikiTanks gives 45 mm for the side of a tank and another source gives 20 mm
- **THEN** the entry holds 45 mm and cites the WikiTanks page

#### Scenario: Value missing in WikiTanks
- **WHEN** WikiTanks gives no sustained march speed for a vehicle
- **THEN** the entry keeps one from another source and names it

#### Scenario: WikiTanks gives a range
- **WHEN** WikiTanks gives a weight of 54 to 57 tonnes and the entry holds 56.9
- **THEN** the entry keeps its value

### Requirement: Armour plates follow one convention
The front, side and rear of a vehicle SHALL be the plate of its superstructure or casemate, or that of the hull when
it is thicker. Turret, mantlet and glacis plates MUST NOT be used. Slopes are stored from vertical.

#### Scenario: Sloped side
- **WHEN** a tank has a 45 mm superstructure side at 40° and a 45 mm vertical hull side
- **THEN** its side is recorded as 45 mm at 40°

#### Scenario: Thin gun shield over a thicker hull
- **WHEN** a self-propelled gun has a 10 mm shield and a 30 mm hull front
- **THEN** its front is recorded as the hull plate

#### Scenario: Source that measures from horizontal
- **WHEN** the source gives a plate at 30° from horizontal
- **THEN** the entry records 60°

### Requirement: Infantry states its real composition
Every infantry entry SHALL have historical data with a source for its composition. Differences between that
composition and the members used in the game MUST be stated in the entry.

#### Scenario: Infantry without historical data
- **WHEN** an infantry entry has no historical data
- **THEN** validation fails and names the entry

#### Scenario: Squad of another size
- **WHEN** a squad had 9 men and the unit has 10 members in the game
- **THEN** the entry records 9 as its historical members and keeps 10 as its game value

### Requirement: Infantry carries weapons that existed
Infantry units other than medics SHALL have at least one weapon. A unit MUST NOT be available before the first year
of every weapon it carries.

#### Scenario: Unarmed squad
- **WHEN** an infantry entry without the role `medic` has no weapons
- **THEN** validation fails and names the entry

#### Scenario: Weapon from a later year
- **WHEN** a squad is available from 1939 and carries a weapon introduced in 1941
- **THEN** validation fails and names the entry and the weapon

### Requirement: The catalogue covers the main units of its factions
Germany, the Soviet Union and the United States SHALL each have infantry, tanks, tank destroyers or assault guns,
reconnaissance vehicles, artillery and anti-tank weapons.

#### Scenario: Browsing the United States
- **WHEN** a user filters the units by the United States
- **THEN** infantry, tanks, tank destroyers, a reconnaissance vehicle, artillery and an anti-tank gun are listed

#### Scenario: Early Soviet tanks
- **WHEN** a user filters Soviet tanks available in 1941
- **THEN** the KV-1, the T-26, the BT-7 and the T-60 are listed besides the T-34
