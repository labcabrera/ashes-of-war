## MODIFIED Requirements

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
