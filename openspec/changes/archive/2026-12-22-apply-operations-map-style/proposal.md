# Proposal

## Why

The application looks generic: it has no typeface of its own, headings differ between pages, pages change abruptly and
some controls are hard to read (contrast of 2.9 to 1). The owner compared three styles in a prototype and chose the
operations map. The German flag also carries a swastika, whose display can be an offence in some countries.

## What Changes

- Give the whole application the look of an operations map: olive ground with contour lines, sand text, red and blue
  as in military maps, and Barlow typefaces served by the application itself.
- Use one heading style on every page and readable contrast in all text and controls.
- Add movement: pages slide, the photograph travels from the card to the profile, cards enter in sequence, units drop
  into their slots, diagram lines are drawn and points count up. It is switched off for those who ask for less motion.
- New home page, with the map, a sharp photograph and movement arrows drawn on the map.
- Use the photograph as the lead of the unit profile, and give the wiki index and the campaign page the new look.
- Replace the German flag with the cross painted on its vehicles, everywhere.
- Add the missing browser icon.

Pointing at a unit lifts its card and brings the photograph closer. The pencil circle of the prototype is left out.

## Capabilities

### New Capabilities

- `visual-style`: the look shared by all pages, its legibility, its movement and the emblems of the factions.

### Modified Capabilities

None. Rules, data, saved armies and what each page offers stay as they are.

## Impact

- `src/theme.ts`, `src/main.tsx`, `src/App.tsx`, the layout, the pages and the components with colours of their own.
- New dependencies: `@fontsource/barlow` and `@fontsource/barlow-condensed` (OFL licence, static files).
- `public/images/factions/german.jpg` is replaced by `german.svg`; `src/utils/images.ts` resolves it.
- Browser tests: new ones for movement, emblems and the photograph; the existing ones must keep passing.
