# AGENTS.md

Ashes of War: public companion web app for a World War II miniatures wargame. It holds the game rules, a
wiki, a catalogue of units, weapons and companies, and an army builder. The rules are still being
designed, so rules, formulas and game values change often. See `README.md` for an overview.

## Hard constraints

- Static site only: no backend, user accounts or external services.
- User data lives only in the browser (`localStorage`). A careless schema change destroys saved armies.
- The UI is bilingual (English and Spanish).

## Commands

Use Node.js 26 (`.nvmrc`) and pnpm. Do not use npm or add a `package-lock.json`.
Pass script arguments without `--`: pnpm forwards it to the script.

```bash
pnpm install          # install dependencies
pnpm run dev          # dev server on http://localhost:5173
pnpm run lint         # ESLint
pnpm run test:run     # Vitest, single run (pnpm test starts watch mode)
pnpm exec vitest run tests/hooks/armies.migration.test.ts   # one file
pnpm run test:e2e     # browser tests of the production bundle (make install-browsers first)
pnpm run build        # type check (tsc -b) and production bundle
pnpm run report:balance HEAD   # list game values that differ from a git revision
pnpm run report:opponent normal easy 64   # battles between two levels of the computer
```

`make help` lists the Makefile targets. The usual ones are `make build`, `make lint`, `make test`, `make check` (the three of
them), `make dev-serve` and `make compose-up` (production bundle in Docker). The Makefile only wraps pnpm, Docker and
`scripts/`: keep its sections and name prefixes, and put longer logic in a script.

Lint, tests and build must pass before a change is done, and the browser tests too if it affects pages or saved armies.
`e2e/pages.spec.ts` takes its addresses from the data: new entries need no test. Vitest does not type check; the build does.

Only run these when explicitly asked:

- `scripts/aws-deploy.sh` (`make release-deploy`): empties the production bucket before uploading.
- Merging into `master` or pushing it: CI publishes a new version. `make release-preview` shows it without publishing.

## Where things live

| Path | Contents |
| --- | --- |
| `src/App.tsx`, `src/pages` | Router and route-level views |
| `src/components/<area>` | Components grouped by feature |
| `src/hooks` | State, filters and persistence |
| `src/domain` | Game logic and types: `schema` (Zod), `ruleset` (formulas), `search` (filters and sorting), `army` (saved lists), `map` (maps and terrain), `battle` (battles by turns). No React, DOM or app imports |
| `src/data` | Game data, bundled at build time; `catalogue.ts` loads it and exposes the calculated units and weapons |
| `src/i18n/{en,es}` | UI strings (`translation.json`) and unit/weapon texts (`descriptions.json`) |
| `public/content/{rules,wiki}` | AsciiDoc content and its `index.json`, fetched at runtime |
| `tests/` | Vitest tests |
| `e2e/` | Playwright browser tests, on desktop and phone sizes |
| `docs/` | Technical documentation in English: architecture, balance and computer opponent. Update it when they change |

## Game data

One JSON file per entry, in `src/data/<kind>/<faction>/`. Faction folders use the `FactionId` values
(`german`, `soviet-union`, `united-states`...). New files are picked up automatically.

- `historical` holds sourced facts, `game` the values set by hand and `overrides` the exceptions to calculated
  values, each with a reason. The schemas in `src/domain/schema` define every kind; types are inferred from them.
- `deriveCatalogue` (`src/domain/ruleset`) calculates the rest with the coefficients of `src/data/ruleset.json`.
  `calculated.ts` decides which values are calculated for an entry. Never store one of them: validation fails.
- Components use `allUnits` and `allWeapons` from `src/data/catalogue.ts`; use the raw entries only to show
  historical data.
- Hand-written game values are balanced by the owner: do not invent or rebalance them; ask when one is missing.
- Never fill historical data from memory. Cite it in `sourceUrl`, or in `sourceNotes` for single values.
- WikiTanks (wikitanks.com) prevails for armoured vehicles, anti-tank guns and aircraft. Use another source only for
  what it does not give, such as sustained march speeds, and name it in `sourceNotes`. Keep a value inside a range it gives.
- Angles are measured from vertical: 0 is a vertical plate. WikiTanks measures from horizontal: convert them.
- Each side of a vehicle is the plate of its superstructure or casemate, or that of the hull when it is thicker. Never
  use the turret, mantlet or glacis.
- `tests/data` validates every entry and compares the game values with `tests/fixtures/catalogue-values.txt`.
  Review that diff before accepting it with `pnpm run test:run -u`.
- After changing the ruleset, or data that changes the cost of published units, raise the ruleset `version`: lists made
  before show a notice.
- `keywords` of a weapon of a unit are those of its mount (`MOUNT_KEYWORDS`): `own-gunner` for every machine gun of a vehicle with a main gun
  except the coaxial ones, and `rear-turret`. They have their entry in the rules, as those of the units.
- `roles` say what a unit can do in a company and never change how it plays; rules go in `keywords`. The list of roles
  is `UNIT_ROLES`. Infantry must have at least one.
- Infantry needs its real composition in `historical` (`members` may differ from the game) and, except medics, weapons
  that already existed in its first year.
- HQ is an ability that a unit has by its place in a company, never a keyword: the `command` of a slot (`company` or `section`). Every company starts with the group `company-hq`, with one mandatory place of `company`:
  for units of the role `command` (shown as HQ) in infantry, and for a tank in those of tanks. Sections of infantry have an optional place of `section`, and platoons of tanks none.
- The loose slots of a company are its support: the diagram draws them last.
- Company rules are groups (`children`) or slots (`accepts`: roles, types, or both). Use `include` and `exclude` unit ids
  only for exceptions. `draft` marks companies the owner has not reviewed.
- `tests/fixtures/company-slots.txt` records which units fit each slot. A new unit or role shows up there: review it.
- `damage` of the ruleset gives what each weapon adds to the damage of a penetration, by its calibre.
- Penetration is calculated for ammunition with a `penetrationTable`, less the `reduction` of the ruleset, since the margin and the die are added in the game; otherwise `armourPenetration` is written by
  hand. Aircraft, infantry and towed weapons have hand-written cost, hit points and movement.
- `shortName` is the name over a unit on the table of a battle, of 14 characters at most. It is needed when `name` is longer, and different for
  each unit of a faction.
- `reviewedAt` is the date a person last validated the entry's content. Do not bump it for mechanical edits.
- Ids start with the faction (`german-...`, `soviet-union-...`) and are the lookup key everywhere: weapon
  references, descriptions and images. File names do not always match the id.
- Saved armies store unit ids, and a unit whose id no longer exists silently stops counting towards the
  budget. Renaming a published unit id requires an entry in `src/domain/army/unit-ids.ts`. Do not
  remove one without deciding what happens to existing armies.
- Weapon images are resolved from the id by `src/utils/images.ts`, which also maps weapon id prefixes to
  factions. Extend it when adding weapons for another faction.

## Saved armies

- Key `aow:armies`. `src/hooks/useArmyList.ts` reads and writes it; the logic is in `src/domain/army`: `store`
  (versions), `arrange` (conversion to the current structure), `edit` (changes), `budget` (limits), `company` (structure
  and problems) and `slots` (which units fit).
- An army is a flat list of nodes linked by `parentId`: exactly one `army` root, no cycles, and `unit` nodes never
  have children. The structure is army > company > groups > unit.
- A company without `companyTypeId` is a free company, without slots. A `free` list has exactly one; a list of
  `companies` can have any number of both kinds.
- In a company with a type, groups and units store the `slotId` of their rule and each unit takes one place
  (quantity 1). Free companies use quantities.
- `arrangeArmy` runs on every load: it adds missing mandatory groups and moves units without a place to another slot or
  to an "Unassigned" free company. It must never lose a unit or change the points.
- `migrateArmiesStore` handles both stored data and imported `.aow.json` files. Armies it cannot read are kept in
  `unreadable`, and data of an unknown version blocks saving, until the user discards them. Never drop either.
- Any change to the persisted shape needs a bump of `ARMIES_SCHEMA_VERSION`, a migration from every earlier
  version, and a test. Tightening `isArmy` or `isNode` can make armies that are valid today unreadable.
- `normalizeArmy` and `normalizeNode` copy known fields only: add new fields there or they are lost on load.
- Renaming a published company id leaves its units without structure; renaming a slot id moves them elsewhere.
- Limits and company problems only inform. They never prevent saving.

## Maps

- `src/domain/map` has the format (`types`, `schema`), the terrain at a point (`geometry`), the changes (`edit`), undo
  (`history`) and what is saved (`store`). Distances are in inches from the top left corner, without squares.
- The last element of a map is at the front. It decides the movement where several overlap; for cover the best one
  counts, and any of them can block sight.
- `src/data/terrain.json` has the effects of each kind. They are a draft of the owner: do not change them without asking.
  An element stores only the effects that differ from its kind.
- Tables are 72 by 48 inches and terrain has the size of the usual pieces for 15 mm (1:100): houses of about 3 inches, roads
  of 2. `AREA_SIZES` and `LINE_WIDTHS` in `edit.ts` have the starting sizes: follow them in the ready-made maps.
- Ready-made maps are in `src/data/maps`, one JSON file each, with their texts in both translation files, under
  `maps.presets.<id>`. New files are picked up automatically.
- Key `aow:maps`, read and written by `src/hooks/useMaps.ts`, apart from the lists. As with them, maps that cannot be read
  are kept in `unreadable`, and data of an unknown version blocks saving, until the user discards them.
- Any change to the saved format needs a bump of `MAPS_SCHEMA_VERSION`, a migration and a test. Tightening `mapSchema` or
  `LIMITS`, or removing a kind of terrain, can make maps that are valid today unreadable.
- Kinds of terrain are told apart by shape or pattern, not only by colour, and never look like a NATO symbol.
- `MapFrame` (`src/components/maps`) zooms and moves a map in the editor and in battles, with the camera of `src/utils/mapCamera.ts`. It writes the
  `viewBox` itself: get places with `getScreenCTM`, never from the size of the drawing. Small screens and maps that are only read use `ZoomFrame`.
- Outlines take their thickness from `outline` (`src/utils/mapDrawing.ts`), so that they do not grow with the zoom. The detail drawn from near never changes the limits of an element.
- Hills use the `relief` colour of the theme, which has to stay behind everything else.
- The steps of the editor are not saved. Angles are always whole degrees.
- The editor needs 900 pixels. Everything it does with the pointer is also possible with the keyboard.

## Battles

- The interface calls this section "Simulator" ("Simulador"). In the code, the addresses and the saved data it is still `battle`.
- `src/domain/battle` resolves a battle without React or data: `follows` (`orders.ts`) takes a battle and an order, and gives the next
  battle or the reason why it is not allowed. It never changes the battle it receives. The screen (`src/components/battle`) only sends
  orders and draws: never put a rule there.
- `force` has who takes part and the deployment, `field` movement, sight, cover and sides, `fire` the shots, and `objectives` the objectives, who controls
  them and the points.
- Battles are won by points: objectives, scored by `startTurn` and `endTurn` (`orders.ts`), and destroyed units, by `remove`. The points are the sum of the `score`
  events: do not save them elsewhere. A side without units does not end the battle, and its turns are passed over (`endTurn`).
  Battles saved before version 8 have no `objectives`, and are still decided by the cost destroyed.
- `src/data/objectives.json` has the layouts, in shares of the front and of the distance to the zones (`placeLayout`). They have to be the same after half a turn.
- Units are deployed one by one, by turns. The side with the initiative (`first`) chooses its zone, and the zones of the copy of the map are
  exchanged so that the first one is always that of side A.
- The facing of infantry is only drawn: it does not change its fire nor the room it takes. Infantry and guns are drawn looking to the top of their box, which turns whole with its arrow, and
  vehicles along their length. Photographs are always horizontal, and only the point of their frame turns (`noseOf`, `src/utils/unitNose.ts`).
  `createBattle` gives each unit the HQ ability (`command`) by its place in its list (`commandPost`), so free lists have none. `commandRange` gives its distance, from `battle.json`: a radio only helps the HQ of a company.
  An HQ of infantry adds `commandRecovery` to the recovery of infantry and guns inside, and one of tanks to that of vehicles (`canCommand`), only in the command phase (`commandOf`, `field.ts`). `CommandAuras` draws the distance.
  `PendingIcon` marks the units that can still do something, with an icon for each phase. `history.ts` takes back the last unit that has moved.
- `aims.ts` has the targets given to each weapon before shooting. The screen keeps them until the phase ends: they are not saved, and `fireAll` turns them into
  the usual orders.
- `crew.ts` has what a vehicle with a main gun fires in a turn: the gun with its free weapons (`own-gunner`), the machine guns, or everything with
  `fullFire`, which `isFull` of the order declares with the first shot. `isFullWith` (`aims.ts`) says if the targets need it. Watch does not use it.
- Open rolls have two dice at most (`openTotal`, `dice.ts`), and a shot that needs more than `MAX_ROLL` is refused.
- `reach.ts` finds where a unit can go and the way there, for the zone and for dragging: out of it, `towards` gives the last valid place in that direction. It only looks for paths: `walk` and `planMove`
  decide the movement. If one of them changes what stops or slows a unit, change the search too.
- `sight.ts` has what a unit would see from a place, with the same functions as a shot (`sightBlocker`, `coverAt`). `SightZone` draws it for the chosen unit, or from where it is being moved: green in the open, orange with stripes with cover.
  `enemiesSeen` gives the enemies in sight, which `BattleUnits` highlights with the same colours, with a broken outline when they have cover.
- `arcs.ts` has where the weapons of a unit can fire (`isFixed`, `turretLimit`), and `FiringArcs` draws it for the chosen one: a ring for every direction, an angle for the rest, and dotted lines when there are only machine guns.
- On a large screen the battle fills the window (`data-fills-window`, read by `AppLayout`). `BattleGame` keeps the state and sends the orders, `BattleTable` draws,
  `UnitPanel` floats over the table with the chosen unit, and `TableTools` opens the units, the log and the keys. Nothing else takes room from the table.
- The left button drags a unit that can move, or its handle; from anywhere else it moves the table and never deselects.
- Organisation is always counted by what is **lost**, as in the rulebook: a counter for each point, and none for an untouched unit. `countersOf` (`fire.ts`) divides it in casualties of
  infantry (red squares, which are never recovered) and the rest (blue circles). Vehicles and guns keep a bar for their hit points.
- During the deployment each side has its units beside the table, A on the left and B on the right. `PhaseSteps` shows the phases.
- `opponent` decides for the computer: `decide` takes what is seen of a battle and gives one order. What only asks about a battle takes a `BattleView`, which has no dice: never give them to it.
  `average.ts` follows the steps of `resolveShot` without rolling, and a test compares both: change them together. Its decisions depend only on the battle; what a `Mind` remembers only saves time.
  `src/data/opponent.json` has the weights of each level, a draft of the owner. After changing them or the rules of fire, check them with `report:opponent`.
  Only the hard level has a `plan`: `campaign.ts` plays the rest of the battle on paper, in points, and `plan.ts` chooses the places of the whole side with it. It is made again
  before each order and never saved. If the points or the control of the objectives change, change `campaign.ts` too.
- `players.ts` says who plays each side (`computer` of a force) and whose each die is (`rollerOf`): each side rolls its own. A new kind of roll has to be decided there.
  `useComputer` asks for the orders and follows them one by one, and `opponentClient` runs the worker (`src/workers`), which only imports the domain. What fails or takes too long gives `simplestOrder`.
- Dice come from `dice.ts` and their state is part of the battle. Never use `Math.random`: reloading must not change a roll.
  The rules ask for them in groups with `dice.ask`, one for each step. `followsWith` takes the groups that the players have rolled, and gives the next one it needs.
  Each die says what is added to it (`parts`), which must give its `need` or its `bonus`: the dialog only shows it.
  `EXTRAS` are the modifiers of the rulebook that players can add to a shot; the event marks them with `isAdded`.
  The cover of the target comes from the table (`coverOf`), and players can choose another one (`cover` of the order): the event keeps it only if it is different.
  A new kind of roll goes in `ROLL_KINDS`, with its texts under `battle.roll`, and in `rollStages.ts` if it is part of an attack.
- `src/data/battle.json` has the modifiers, distances and limits. They are a draft of the owner: do not change them without asking.
  The rulebook gives the same values, and `tests/data/battle-rules.test.ts` compares both: change them together.
  So does the summary of the wiki, `how-shooting-works.adoc`.
- Infantry without cover is easy to hit, and most of all for the automatic fire of machine guns (`open`). Cover saves casualties (`save`, one roll for each, after every
  check) but not organisation. Only a natural 1 on a unit that had already lost `casualtyDisorder` points is a casualty: pinning comes first.
  Automatic fire ignores part of the cover. `shelterModifiers` and `saveFor` in `fire.ts` have these rules.
- A hit on armour rolls `penetrationDie` more than a D6, never again with a 6, and what exceeds the armour also goes to the damage. A target without armour has no such roll. `damageFor` (`fire.ts`)
  gives the hit points and the organisation of each kind of damage: none destroys a target that still has hit points. The mean turns of the duels in `battle.test.ts` are the balance that the owner approved.
- The log is made of events. A new kind of event, reason or state needs its text in both languages, under `battle`, and its case in
  `src/utils/battleText.ts`.
- Key `aow:battles`, read and written by `src/hooks/useBattles.ts`. A battle keeps its own map and the ids of its units, so changing a
  list or a map does not affect it. Their values come from the catalogue.
- As with lists and maps, battles that cannot be read are kept in `unreadable`, and data of an unknown version blocks saving, until the
  user discards them. A battle with a unit id that no longer exists cannot be read.
- Any change to the saved format, events included, needs a bump of `BATTLES_SCHEMA_VERSION`, a migration and a test.
- Aircraft, medics, mortars and artillery do not take part yet (`leftOutReason`).
- Playing needs 900 pixels. Everything is also possible with the keyboard.

## Text and content

- Never hardcode UI text: use `t()` and add the key to both translation files.
- Company texts are in both translation files, under `companies.catalogue.<id>`.
- Unit and weapon texts go in both `descriptions.json` files, keyed by id. Read them with `getDescription`,
  which falls back to the other language.
- Rules and wiki pages are AsciiDoc. A new page needs an entry in the section's `index.json` and its
  `titleKey` in both translation files.
- Language fallback differs: rules use `files.en` when there is no `es`; wiki uses `files.es` when there is
  no `en`.
- Spanish is the reference language for the rules. Chapters without an English version list the Spanish file as `en`.
- Rules and wiki share `src/components/reading`. The list of sections of a page comes from its `h2` and `h3` headings
  (`sectionsOf`), and the order of `index.json` is the reading order. The `:toc:` of the files is ignored.
- The dialog of a unit keyword shows its entry in `rules/es/keywords.adoc`: the section whose anchor is the keyword
  without its value (`[#transport]` for `transport-10`). Blocks with `TODO` are hidden, and an entry with nothing else is
  shown as pending. `tests/data/keywords.test.ts` lists the ones without a rule.
- Links starting with `/` inside AsciiDoc become client-side navigation (`src/utils/asciidoc.ts`,
  `useRouterLinks`).
- The HTML is injected unsanitised, so only pass content from this repository to `convertToHtml`.

## Code conventions

- TypeScript is strict, with `noUncheckedIndexedAccess`: indexed access may be `undefined`.
- Function components with a default export. Style with MUI `sx` and the tokens in `src/theme.ts`.
- `src/theme.ts` decides colours, typefaces and movement, with three `themes` (`german`, `soviet`, `allied`) that only
  differ in their colours. Use palette names, or `colours`, `slotStyles` and `veil` from `useTheme`, never fixed colours.
  `tests/theme.test.ts` checks that every theme is readable. In all of them red is for actions and what is missing, and
  blue for links, focus and what is mandatory. A colour is never the only sign of a state.
- `src/hooks/useDisplaySettings.tsx` keeps the theme of the user, and the view, the names and the command range of the units, what they see, their firing angles, and the objectives and their range in battles (`aow:display-settings`), and applies the theme. Tests of
  components that read those colours need its `DisplaySettingsProvider`.
- `GameIcon` (`src/components/symbols`) has the icons of values, resources, sections and modifiers, always beside their name (`IconLabel`). Do not use one of MUI for
  something that it already has. A new part of a roll needs its icon there.
- Unit types are always shown with `NatoSymbol`. Only the table of a battle can show photographs instead, if the player asks for them.
- Every page has one `h1`, from `PageHeading` or with the `h1` variant. Panels of a profile use `Section`.
- Nothing is drawn over the photographs of units. Germany is shown with the cross of its vehicles
  (`public/images/factions/german.svg`), never with its flag.
- Files usually start with a short block comment stating their purpose. Code and comments are in English.

## Workflow

- Commit messages follow Conventional Commits, starting in lower case (`feat: added unit search`). `feat` and `fix` are
  for what players notice, game data and rules included, and they reach the release notes: write them for players.
  Use `docs`, `test`, `ci`, `build`, `refactor` or `chore` for the rest. The table is in `README.md`.
- Work on `develop`. Merging it into `master`, with a merge commit, makes CI create the version, tag and notes with
  semantic-release (`release.config.js`). Never create tags or change `version` in `package.json` by hand.
- When a version changes the saved army format, add a list saved by it to `e2e/saved`. Never edit the existing ones.
- OpenSpec (`openspec/`) is used for spec-driven changes: propose, apply, archive. Use it for new features
  and for behaviour or data-model changes; small fixes and content edits don't need it.
