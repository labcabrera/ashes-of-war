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
