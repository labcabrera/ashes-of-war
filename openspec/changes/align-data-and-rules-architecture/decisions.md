# Decisions taken while applying this change

The project owner asked for every decision to be approved automatically and reviewed afterwards. Items marked
**Review** change the game balance or rest on weak evidence.

## 1. Data corrections

- **US vehicles.** Weight, engine, crew and production come from afvdatabase.com. Their game armour was stored in
  millimetres (51 instead of 9) and has been recalculated.
- **Review: off-road speed of the M4A1, M4A2 and M4A4.** No source gives it. They use 24 km/h, the figure for the
  M4 and the lowest of the range for the family. The Stuart's 30 km/h comes from a search extract of ww2db whose
  page could not be opened. Each entry says so in `sourceNotes`.
- **M4A3** is described as the M4A3(75)W, because the entry has its armour and starts in 1944.
- **IS-1.** All its angles were measured from horizontal: the side was at 90 degrees. They are now measured from
  vertical, like the rest. Front armour goes from 12 to 14 and rear from 6 to 7.
- **Service years.** Panzer IV A 1937–1941, B/C from 1938, D 1939–1944, Tiger I from 1942, Tiger II from 1944.
  **Review:** the B/C still ends in 1945, since no source with an end date was found.
- **Kradschützen** stay available from 1939: production now starts in 1935 to include the BMW R12.
- Two fields changed in the historical data: `sustainedMarch` is optional and `sourceNotes` is new.

Errors noticed and **not** changed, because they need a decision or a better source:

- M3 Stuart: front plate stored as 51 mm at 16 degrees; afvdatabase.com gives 38 mm at 17.
- Shermans: roof stored as 25 mm; afvdatabase.com gives 19 mm.
- IS-2: front plate stored as vertical, so it is weaker (12) than the IS-1 (14).

## 2. Domain and schemas

- Zod only runs in the tests and on the balance page. The lists the interface needs (`values.ts`) do not import it.
- Inclinations must be below 90 degrees, which would have caught the IS-1 error.
- `reviewedAt` is required only with historical data: infantry has none, and no date was invented for it.
- Vehicles need a weight, since it decides how easy they are to hit.

## 3. Movement and armour

- **Cross-country movement drops**, as planned: a Panzer IV G goes from 13 to 7 inches at tactical speed. Nothing
  else changed except road movement of the US vehicles, whose old values were not calculated.
- **Review: the root CSV files were deleted.** `weapons.csv` had reference rows for guns that are not in the
  catalogue (US 90 mm M3 and M2HB, British QF 75 mm, 17-pounder and BESA, Soviet DShK and DT). They can be
  recovered with `git show 6e3f0da:weapons.csv`.
- The three data scripts were deleted. The balance report cannot read revisions before this group.
- Aircraft, infantry and towed weapons keep hand-written movement.

## 4. Penetration, hitting, hit points and cost

- **Hitting.** `hitOn` became `ballistic = 7 - hitOn` in the 100 profiles. A one-off check confirmed that all of
  them keep their odds against infantry; it is not a permanent test, because it would block rebalancing.
- **Review: vehicle cost.** Points = front armour × 1 + side armour × 0.5 + best penetration × 1.25 + cruise
  cross-country movement × 0.2 + hit points × 1.5. The mean difference with the old costs is 7 points.
  A pure fit gives almost no weight to armour or guns, so the coefficients were searched for within sensible limits.
  - Fall most: Sturmtiger, Tiger I (68 to 48), Tiger II (95 to 75), Panzerwerfer, Hummel, Panzer IV A to D.
  - Rise most: Ferdinand and Elefant (about 60 to 75), T-34/76 1943 (20 to 33), SU-100.
  - The formula ignores high explosive, so artillery and rocket vehicles come out cheap.
- Ammunition marked as limited (APCR) does not count towards the cost if the weapon has a regular one.
- **Aircraft** keep hand-written cost and hit points.
- **Weapons added from the old CSV files:** KwK 30 and MG 34 to the Sd.Kfz. 222, leFH 18 to the Wespe and D-5T to the
  T-34/85. They had none, although the project's own notes listed them. **Review:** the T-34/85 mostly carried the
  ZiS-S-53, which is not in the catalogue.
- **Penetration tables** for 17 guns, from Wikipedia. The least certain are the KwK 37 (the page asks for a
  citation), D-5T and D-10S (plate angle deduced). Each says so in `sourceNotes`.
- **Review: guns still without a table**, which keep their hand-written value:
  - No table found: 8.8 cm FlaK 36, 2 cm KwK 38, D-25T (only its A-19 relative), automatic cannons.
  - Table without plate angle: 45 mm M1937 and M1942, F-34, F-32, L-11, BS-3.
  - Table too short: 2 cm KwK 30 (500 m, and the base distance is 600 m).
  - US 37 mm M6: figures without distances.
  - HEAT and high explosive have no table because they do not depend on distance.
- `german-8,8-cm-kwk-43` and `german-kwk-43-l71` are the same gun. Both were kept.
- Every started step beyond the base distance costs one point, as in the example of the rules.
- Unused components `WeaponDetail` and `WeaponFilters` were deleted, and the four copies of the weapon profile table
  became one. Movement is shown with the inch sign (") instead of the foot sign (').
- **Rules.** The old notes at the end of the shooting chapter were deleted because heavy and light fire already had them.
  Still open: whether a natural 1 always misses.

## 5. Balance lab

- The page is at `/balance`, linked only in the footer because it is a design tool, not something players need.
- It edits numbers, not formulas: changing a formula still needs code.
- The draft is stored under `aow:ruleset-draft`. An invalid value is marked and not applied.

## 6. Unit search

- Units outside the selected years are now left out. Before, they were shown dimmed.
- Best penetration uses regular ammunition, as the cost does; limited ammunition does not count.
- The table is grouped by unit type only when sorted by name, so other orders compare all the units.
- Units and weapons no longer keep separate filters: changing tab starts a new search, and going back restores the
  previous one.
- The "back to catalogue" button also returns to the search the user came from.

## 7. Army builder

- **Review: resource limits** now grow with the points of the list. The old 180-point limits were kept as rates, so a
  1000-point German list goes from 30 fuel to 167.
- The army types file (`army-types.json`) was deleted. It only provided those limits; its descriptions and years were
  never shown. It can be recovered with `git show 23dc40e:src/data/army-types/army-types.json`.
- **Company slots.** Units fill the innermost slots, and the limits of a group multiply theirs: with 2 to 3 platoons of 2
  to 3 squads, the company needs 4 to 9 squads. A new unit goes to the slot that needs it most and can be moved by hand.
- **Review:** the company texts were only in Spanish or English depending on the company. Both languages were completed.
- Adding the same unit again to an element raises its quantity instead of adding another line.
- Points and year can be changed after creating the list. A list without a year offers every unit.
- A list that cannot be read is kept apart and the rest keep working. If the whole store is unreadable, nothing can
  be saved until the user discards it.
- A change that cannot be saved stays on screen, so the list can still be exported.
- A duplicated list keeps the ruleset version of the original. The notice disappears after the first edit.
- The open list is part of the page address.
- The printable view has two buttons on screen, which are not printed.

## 8. Loading and final checks

- Rules, wiki and balance pages load on demand. The initial bundle went from 1.79 MB to 1.00 MB (514 to 301 kB
  compressed). Most of the rest is the catalogue data, MUI and React.
- Fixed while checking every page: fourteen rule chapters had no English title, and four of
  them pointed to English files that do not exist, so they showed the source of the home page. They now show the
  Spanish text, like the other untranslated ones.
