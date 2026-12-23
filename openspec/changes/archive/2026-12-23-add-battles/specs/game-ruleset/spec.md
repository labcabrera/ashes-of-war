# Spec Delta

## ADDED Requirements

### Requirement: Weapon damage follows the calibre
The damage bonus of a heavy or artillery weapon SHALL be calculated from its historical calibre with the bands of the
ruleset. Shaped charges MUST use a single value, whatever their calibre. The profile of a weapon MUST show its damage.

#### Scenario: Gun of a Panzer IV
- **WHEN** the damage of a 75 mm gun is calculated
- **THEN** it is +2

#### Scenario: Shaped charge
- **WHEN** the damage of a Panzerfaust of 149 mm is calculated
- **THEN** it is +3, the value of shaped charges, and not that of its calibre
