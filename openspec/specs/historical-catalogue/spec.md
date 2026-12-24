# historical-catalogue Specification

## Purpose
Defines the historical reference data held for each unit and weapon, so that game values can be calculated
from facts that are sourced, validated and independent of the current balance.

## Requirements

### Requirement: Historical data is kept apart from game values
Every unit and weapon entry, including infantry, SHALL keep historical data separate from hand-written game
values. An entry MUST NOT contain a stored copy of a value that the ruleset calculates.

#### Scenario: Entry contains a calculated value
- **WHEN** a vehicle entry with historical armour also stores its game armour as a plain value
- **THEN** validation fails and names the entry and the field

### Requirement: Entries are validated
The system SHALL validate every catalogue entry, company, army type and the ruleset against one schema per
kind. All errors MUST be reported together, each naming the entry and the field.

#### Scenario: Several invalid entries
- **WHEN** a towed weapon lacks its cost and a company refers to an unknown unit
- **THEN** validation fails with one message for each problem

### Requirement: Historical data has a source
Every entry with historical data SHALL state its source and the date of its last review.

#### Scenario: Missing source
- **WHEN** an entry has historical data without a source
- **THEN** validation fails and names the entry

### Requirement: Service years agree with production
A unit's first available year MUST lie within its historical production years when both are recorded.

#### Scenario: Unit available before it was built
- **WHEN** an entry is available from 1942 and its production started in 1944
- **THEN** validation fails and names the entry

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

### Requirement: Units have a short name
A unit entry SHALL be able to have a short name, of 14 characters at most, for where there is little room. It MUST have one when its name is longer than that, and two units of a faction MUST NOT share it.
A unit without a short name is shown with its name.

#### Scenario: Long name without a short one
- **WHEN** a unit called "Wehrmacht Grenadier Squad" is added without a short name
- **THEN** the tests of the catalogue fail and name the unit

### Requirement: Each faction with infantry has a company command
The catalogue SHALL have a company command with a command keyword for Germany, the Soviet Union and the United States. Its real composition MUST be sourced, and the differences with the one of the game MUST be explained.

#### Scenario: Command of a Soviet company
- **WHEN** the owner of a Soviet list looks for units with the role of command
- **THEN** there is one, with the source of its composition and the distance of its command
