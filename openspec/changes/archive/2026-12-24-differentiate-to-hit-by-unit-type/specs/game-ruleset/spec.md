# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: To-hit depends on the type and the weight
The to-hit of a unit SHALL be calculated from its type and its combat weight, with bands of the ruleset: 8 for infantry; 6, 5 or 4 for towed weapons up to 0.7 tonnes, up to 3 tonnes and heavier; and 6, 5 or 3 for
vehicles up to 10 tonnes, up to 35 tonnes and heavier. Aircraft have a 7.

#### Scenario: Squad and anti-tank gun
- **WHEN** a user compares a rifle squad with a 7.5 cm PaK 40
- **THEN** the squad has an 8 and the gun a 5

#### Scenario: Light and heavy guns
- **WHEN** a user looks at a 3.7 cm PaK 36 of 0.3 tonnes and at an 8.8 cm PaK 43 of 3.65 tonnes
- **THEN** the first has a 6 and the second a 4

#### Scenario: Versions of the same tank
- **WHEN** a user compares the T-34/76 of 1942 with that of 1943 and with a T-34-85
- **THEN** the three have a 5
