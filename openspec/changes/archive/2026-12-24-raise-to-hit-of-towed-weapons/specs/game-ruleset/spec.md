## MODIFIED Requirements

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
