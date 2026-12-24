# Add the icons of the game

## Why

The values of a unit, the sections of the application and the modifiers of a roll are only told apart by reading them, and the few icons there are belong to a general library: the same medal means a cost, a unit and a description.

## What Changes

- Own SVG icons without background, in the colour of the text, for the values of units and weapons, the resources, the sections and everything that is added to a roll.
- They are shown beside their names in the profile of a unit, the catalogue table, the comparison, the weapon profiles, the budget of a list, the battle (profile, bars, ways of shooting and modifiers), the header, its menu on phones, and the home page.
- The icons of the general library with the same meaning are replaced. Those of common actions (close, delete, zoom) stay.

Out of scope: the types of unit, which keep their NATO symbols, and the printable list, which stays as text.

## Capabilities

### Modified Capabilities

- `visual-style`: the game has its own icons.

## Impact

- `src/components/symbols/GameIcon.tsx`, and the components that show those names. No data, saved format or rule changes.
